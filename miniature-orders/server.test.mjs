import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createShop } from './server.mjs'

// Exercise the real HTTP routes and SQL in memory, with no merchant or email traffic.
test('Miniature checkout, payment confirmation and workshop updates', async t => {
  const db = new PGlite()
  let server
  t.after(async () => {
    if (server?.listening) await new Promise(resolve => server.close(resolve))
    await db.close()
  })
  await db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const env = {
    PUBLIC_URL: 'https://ascendance-orders.onrender.com', PAYMENTS_MODE: 'test',
    ADMIN_PASSWORD: 'test long 24-char secret', SHOP_SECRET: 'm'.repeat(48)
  }
  const guide = 'https://ascendance-box-guide.onrender.com'
  const buyer = {name:'Example Buyer', address:'1 Example Way\nExample, CO 80817\nUS', email:'buyer@example.org'}
  const started = []
  const paid = new Set()
  const pay = {
    available: {stripe:true, paypal:true},
    async start(order) {
      started.push(order)
      const id = (order.provider === 'stripe' ? 'cs_test_demo' : 'PAYPALTEST') + started.length
      const url = order.provider === 'stripe' ? 'https://checkout.stripe.com/c/pay/' + id :
        'https://www.sandbox.paypal.com/checkoutnow?token=' + id
      return {id,url}
    },
    async confirm(order) {
      return paid.has(order.providerId) ?
        {...buyer, paymentId:'pi_' + order.providerId, currency:'USD', amount:order.amount} : null
    },
    async webhook(provider, raw, headers) {
      if (provider !== 'stripe' || headers['stripe-signature'] !== 'fake-verified') throw new Error('Invalid test signature')
      return {providerId:JSON.parse(raw.toString()).id}
    }
  }
  server = createShop({db,env,pay,sendMail:async () => true})
  server.listen(0, '127.0.0.1')
  await once(server,'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  async function api(path, body, headers={}) {
    const origin = path === '/checkout' ? guide : env.PUBLIC_URL
    const res = await fetch(base + '/api' + path, {
      method:body ? 'POST' : 'GET', body:body && JSON.stringify(body),
      headers: {
        ...(body && {'Content-Type':'application/json'}),
        ...(!path.startsWith('/webhooks/') && {Origin:origin}), ...headers
      }
    })
    const data = await res.text()
    return {status:res.status, ok:res.ok, cookie:res.headers.get('set-cookie')?.split(';')[0],
      body:data && res.headers.get('content-type')?.includes('application/json') ? JSON.parse(data) : data}
  }
  const cart = Array.from({length:16}, () => [1,0])
  const request = {cart,provider:'stripe',requestId:randomUUID()}
  for (const invalid of [[],cart.slice(1),[[-1,0], ...cart.slice(1)],[[1,1.5], ...cart.slice(1)]]) {
    const r = await api('/checkout',{...request,requestId:randomUUID(),cart:invalid})
    assert.ok(r.status >= 400 && r.status < 500, 'Reject malformed cart')
  }
  assert.equal(started.length,0)
  const first = await api('/checkout',request)
  assert.ok(first.ok)
  assert.equal(started[0].amount,5700)
  assert.equal(started[0].shipping,700)
  const again = await api('/checkout',request)
  assert.ok(again.ok)
  assert.equal(again.body.url,first.body.url)
  assert.equal(started.length,1,'Retry must reuse the same provider checkout')
  const pp = await api('/checkout',{cart:cart.map(() => [0,1]),provider:'paypal',requestId:randomUUID()})
  assert.ok(pp.ok)
  assert.equal(started[1].amount,10700)
  const token = new URL(started[0].returnUrl).hash.slice(1)
  assert.ok(token)
  assert.equal((await api('/track',{token})).status,202)
  assert.equal((await api('/orders')).status,401)
  const login = await api('/login',{password:env.ADMIN_PASSWORD})
  assert.ok(login.ok && login.cookie)
  const auth = {Cookie:login.cookie}
  const list = async () => (await api('/orders',undefined,auth)).body.orders
  assert.deepEqual(await list(),[],'Pending orders stay out of the paid queue')
  const event = {id:'cs_test_demo1'}
  paid.add(event.id)
  const bogus = await api('/webhooks/stripe',event,{'stripe-signature':'bogus'})
  assert.ok(bogus.status >= 400 && bogus.status < 500)
  assert.deepEqual(await list(),[],'Unsigned event must not settle the order')
  for (let i=0; i<2; i++) {
    const hook = await api('/webhooks/stripe',event,{'stripe-signature':'fake-verified'})
    assert.ok(hook.ok)
  }
  const orders = await list()
  assert.equal(orders.length,1,'Repeated webhook must not duplicate the paid order')
  const [order] = orders
  assert.equal(order.status,'Paid')
  assert.equal(order.email,buyer.email)
  assert.equal(order.trackUrl,started[0].returnUrl)
  const path = '/orders/' + order.id
  const update = {status:'Printing',note:'Now on the printer.',tracking:'',updated:order.updated,notify:false}
  assert.equal((await api(path,update)).status,401)
  const save = await api(path,update,auth)
  assert.ok(save.ok)
  assert.equal(save.body.order.status,update.status)
  assert.equal((await api(path,{...update,status:'Packing'},auth)).status,409,'Reject stale status updates')
  const result = await api('/track',{token})
  assert.equal(result.status,200)
  assert.equal(result.body.order.status,update.status)
  assert.equal(result.body.order.note,update.note)
  assert.equal(result.body.order.amount,5700)
  for (const field of ['id','email','address','name','trackUrl','providerId','paymentId'])
    assert.ok(!(field in result.body.order),'Tracking page leaked ' + field)
  for (const secret of [buyer.name,buyer.email,'1 Example Way',token,event.id])
    assert.ok(!JSON.stringify(result.body).includes(secret),'Private detail included in tracking response')
  assert.ok(!(await api('/track',{token:randomUUID()})).ok)
})
