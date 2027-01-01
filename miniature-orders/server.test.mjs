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
  assert.equal(result.body.order.tax,0)
  assert.equal(result.body.order.shipping,700)
  for (const field of ['id','email','address','name','trackUrl','providerId','paymentId'])
    assert.ok(!(field in result.body.order),'Tracking page leaked ' + field)
  for (const secret of [buyer.name,buyer.email,'1 Example Way',token,event.id])
    assert.ok(!JSON.stringify(result.body).includes(secret),'Private detail included in tracking response')
  assert.ok(!(await api('/track',{token:randomUUID()})).ok)
})

test('Taxed quotes, legacy sessions, tracking, staff and mail agree on the verified charge',async t=>{
  const db=new PGlite()
  const schema=readFileSync(new URL('./schema.sql',import.meta.url),'utf8')
  await db.exec(schema)
  const cart=Array.from({length:16},()=>[1,0])
  const env={PAYMENTS_MODE:'live',ADMIN_PASSWORD:'owner local fixture pass',WORKSHOP_PASSWORD:'workshop local fixture pass',
    SHOP_SECRET:'A'.repeat(42),PUBLIC_URL:'https://ascendance-orders.onrender.com'}
  const attempts=[],messages=[],paid=new Map()
  // All payment and sender operations stay in this process, even in simulated live mode.
  const pay={available:{stripe:true,paypal:true},
    async start(order){
      attempts.push(order)
      const id='cs_live_order'+attempts.length
      return {id,url:'https://checkout.stripe.com/c/pay/'+id}
    },
    async confirm(order){
      const response=paid.get(order.providerId)
      if(!response)return null
      return {currency:'USD',paymentId:'pi_'+order.id,email:'buyer@example.org',address:'Example, DE',name:'Sample',...response}
    },
    async webhook(p,raw){return {providerId:JSON.parse(raw).id}}
  }
  let server
  t.after(async()=>{if(server?.listening)await new Promise(resolve=>server.close(resolve));await db.close()})
  async function open(enabled){
    if(server?.listening)await new Promise(resolve=>server.close(resolve))
    server=createShop({db,env:{...env,STRIPE_TAX_ENABLED:String(enabled)},pay,
      sendMail:async message=>{messages.push(message);return true}})
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
  }
  const request=async(path,body,cookie)=>{
    const url='http://127.0.0.1:'+server.address().port+'/api/'+path
    const res=await fetch(url,{method:body?'POST':'GET',headers:{
      Origin:path==='checkout'?'https://ascendance-box-guide.onrender.com':env.PUBLIC_URL,
      'Content-Type':'application/json',...cookie&&{Cookie:cookie}
    },body:body&&JSON.stringify(body)})
    return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]}
  }
  const old={cart,provider:'stripe',requestId:randomUUID()}
  await open(false)
  assert.equal((await request('checkout',old)).status,200)
  assert.equal(attempts[0].stripeTax,false)
  await open(true)
  assert.deepEqual((await request('config')).data,{mode:'live',stripe:true,paypal:false,stripeTax:true,paintVersion:1})
  assert.equal((await request('checkout',old)).data.error,'expired')
  assert.equal((await request('checkout',{...old,requestId:randomUUID(),provider:'paypal'})).status,503)
  const taxed={...old,requestId:randomUUID(),stripeTax:false,tax:0,amount:1}
  const first=await request('checkout',taxed)
  assert.equal((await request('checkout',taxed)).data.url,first.data.url)
  assert.equal(attempts.length,2)
  assert.equal(attempts[1].stripeTax,true)
  assert.equal(attempts[1].amount,5700)
  assert.equal(attempts[1].items.length,1,'Do not send the tax receipt row as Stripe merchandise')
  const track=i=>request('track',{token:new URL(attempts[i].returnUrl).hash.slice(1)})
  assert.equal((await track(1)).status,202)
  const id='cs_live_order2'
  paid.set(id,{amount:6156,tax:456})
  await Promise.all([track(1),request('webhooks/stripe',{id})])
  const record=(await track(1)).data.order
  assert.deepEqual([record.amount,record.shipping,record.tax],[6156,700,456])
  assert.equal(record.items.length,1)
  assert.equal(record.items[0].unit,5000)
  assert.equal(messages.length,2,'Send only one shop alert and one buyer receipt')
  for(const m of messages)assert.ok(m.content.includes('Miniatures $50.00\nUS shipping $7.00\nSales tax $4.56\nTotal paid $61.56 USD'))
  const auth=await request('login',{password:env.WORKSHOP_PASSWORD})
  const desk=(await request('orders',undefined,auth.cookie)).data
  assert.equal(desk.orders.length,1)
  assert.equal(desk.orders[0].amount,6156)
  assert.equal(desk.orders[0].tax,456)
  assert.equal(desk.orders[0].shipping,700)
  const update=await request('orders/'+desk.orders[0].id,{updated:record.updated,status:'Painting',note:'Finishing',tracking:'',notify:true},auth.cookie)
  assert.equal(update.data.order.amount,6156)
  assert.equal(messages.length,3)
  assert.ok(messages[2].content.includes('Sales tax $4.56'))
  assert.equal((await request('checkout',taxed)).data.url,attempts[1].returnUrl)
  assert.equal((await request('checkout',{...taxed,cart:cart.map(()=>[0,1])})).status,409)
  assert.equal((await request('checkout',{...old,requestId:randomUUID()})).status,200)
  paid.set('cs_live_order3',{amount:5700,tax:0})
  assert.equal((await track(2)).data.order.tax,0)
  paid.set('cs_live_order1',{amount:5700})
  assert.equal((await track(0)).data.order.amount,5700)
  const totals=await db.query('SELECT amount,items FROM miniature_orders ORDER BY number')
  assert.deepEqual(totals.rows.map(row=>row.amount),[5700,6156,5700])
  assert.deepEqual(totals.rows[0].items,record.items,'An older untaxed session retains its original receipt')
  for(const [row,tax] of [[totals.rows[1],456],[totals.rows[2],0]]){
    assert.deepEqual(row.items.at(-1),{kind:'sales_tax',name:'Sales tax',unit:tax,quantity:1})
    assert.equal(row.items.reduce((n,x)=>n+x.unit*x.quantity,700),row.amount)
  }
  await open(false)
  const saved=(await track(1)).data.order
  assert.deepEqual([saved.shipping,saved.tax,saved.amount],[700,456,6156])
})

test('A custom finish stays bound to the paid cart and only staff can fetch its strokes', async t => {
  const db = new PGlite()
  await db.exec(readFileSync(new URL('./schema.sql', import.meta.url),'utf8'))
  const env = {PUBLIC_URL:'https://ascendance-orders.onrender.com',PAYMENTS_MODE:'live',
    ADMIN_PASSWORD:'owner fixture password',WORKSHOP_PASSWORD:'workshop fixture password',
    SHOP_SECRET:'X'.repeat(48),STRIPE_TAX_ENABLED:'true'}
  const traffic=[],messages=[]
  const pay={
    available:{stripe:true,paypal:true},
    async start(q) {
      traffic.push(q)
      return {id:'cs_fake',url:'https://checkout.stripe.com/fake'}
    },
    async webhook(){return {providerId:'cs_fake'}},
    async confirm(q) {
      traffic.push(q)
      return {currency:'USD',amount:q.amount+777,tax:777,paymentId:'pi_fake',
        name:'Sample',email:'sample@example.org',address:'Example, DE'}
    }
  }
  const server=createShop({db,env,pay,sendMail:async m=>{messages.push(m);return true}})
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await db.close()})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const api=async(path,body,cookie)=>{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
      method:body?'POST':'GET',body:body&&JSON.stringify(body),
      headers:{Origin:path==='checkout'?'https://ascendance-box-guide.onrender.com':env.PUBLIC_URL,
        'Content-Type':'application/json',...cookie&&{Cookie:cookie}}
    })
    return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}
  }
  const stroke=['p','#bc0a12',12,100,1,1,[0,1,1199,1799]]
  const f={mask:63,strokes:[stroke,['e','#00FFff',160,5,0,0,[1,3]]]}
  const b={mask:0,strokes:[]}
  const design={hero:'H001',f,b}
  const cart=Array.from({length:16},()=>[0,1])
  cart[0]=[1,2]
  const paint=[design,{hero:'H016',b:{mask:5,strokes:Array(300).fill(stroke)}}]
  const request={cart,provider:'stripe',requestId:randomUUID(),paint}
  for(const invalid of [[design,design],[{hero:'H017',f}],[{hero:'H001'}],
    [{...design,extra:'unexpected'}],[{...design,b:{mask:64,strokes:[]}}],
    [{hero:'H002',f:{mask:0,strokes:[['p','#bc0a12',1,100,1,1,[1200,0]]]}}],
    [{hero:'H001',f:{mask:3,strokes:[['p','https://invalid.example',1,100,1,1,[0,0]]]}}],
    [{hero:'H001',f:{mask:0,strokes:Array(4001).fill(stroke)}}]]) {
    const bad=await api('checkout',{...request,paint:invalid})
    assert.equal(bad.status,400)
    assert.equal(bad.body.error,'invalid_paint')
  }
  assert.equal((await api('checkout',{...request,cart:cart.map(()=>[1,0])})).status,400)
  const many=Array.from({length:3},(_,i)=>({hero:'H00'+(i+1),f:{mask:0,strokes:Array(4000).fill(stroke)}}))
  many.push(paint[1])
  const tooLarge=await api('checkout',{...request,paint:many})
  assert.equal(tooLarge.status,413)
  assert.equal(tooLarge.body.error,'paint_too_large')
  assert.equal((await api('login',{password:'x'.repeat(8200)})).status,413)
  assert.equal(traffic.length,0)
  const first=await api('checkout',request)
  assert.equal(first.status,200)
  assert.deepEqual((await api('checkout',request)).body,first.body)
  assert.equal((await api('checkout',{...request,paint:[design]})).status,409)
  assert.equal((await api('checkout',{...request,paint:undefined})).status,409)
  assert.equal(traffic.length,1)
  assert.equal(traffic[0].amount,12200)
  assert.equal(traffic[0].items.length,3)
  const id=traffic[0].id
  const path='orders/'+id+'/paint'
  const auth=(await api('login',{password:env.WORKSHOP_PASSWORD})).cookie
  assert.equal((await api(path,undefined,auth)).status,404)
  assert.equal((await api('webhooks/stripe',{})).status,200)
  assert.equal((await api(path)).status,401)
  const refs=await api(path,undefined,auth)
  assert.deepEqual(refs.body,{paint})
  const owner=(await api('login',{password:env.ADMIN_PASSWORD})).cookie
  assert.deepEqual((await api(path,undefined,owner)).body,refs.body)
  const track=await api('track',{token:new URL(traffic[0].returnUrl).hash.slice(1)})
  assert.equal(track.body.order.amount,12977)
  assert.equal(track.body.order.tax,777)
  assert.equal(track.body.order.shipping,700)
  assert.equal(track.body.order.customHeroes,undefined)
  const desk=(await api('orders',undefined,auth)).body
  const [order]=desk.orders
  assert.deepEqual(order.customHeroes,['Sir Aldric Ironwall','Asha Spiritwalker'])
  assert.equal(order.items.length,3)
  const payload={updated:order.updated,status:'Painting',note:'',tracking:'',notify:true}
  const changed=(await api('orders/'+id,payload,auth)).body
  assert.deepEqual(changed.order.customHeroes,order.customHeroes)
  assert.deepEqual((await api(path,undefined,auth)).body,{paint})
  assert.equal((await api('checkout',{...request,paint:[design]})).status,409)
  assert.equal(messages.length,3)
  assert.doesNotMatch(JSON.stringify([traffic,messages,track.body,desk,changed]),/bc0a12|strokes|H001/)
  assert.equal((await api('logout',{},auth)).status,200)
  assert.equal((await api(path,undefined,auth)).status,401)
})
