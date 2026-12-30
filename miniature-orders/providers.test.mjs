import { test } from 'node:test'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import { providers } from './providers.mjs'

// No API keys, network calls, mail, or live customer records in these tests.
const env = {
  PAYMENTS_MODE: 'test', STRIPE_SECRET_KEY: 'sk_test_example',
  STRIPE_WEBHOOK_SECRET: 'whsec_example', PAYPAL_WEBHOOK_ID: 'WEBHOOKID',
  PAYPAL_CLIENT_ID: 'example', PAYPAL_CLIENT_SECRET: 'sample'
}
const cart = {
  id: 'fd6ba70d-8575-4e02-a389-635141c601ae', amount: 7700, shipping: 700,
  items: [{ name: 'Unpainted set', quantity: 1, unit: 5000 }, { name: 'Painted hero', quantity: 2, unit: 1000 }],
  returnUrl: 'https://shop.example/return#test', cancelUrl: 'https://shop.example/cancel'
}
const card = { ...cart, provider: 'stripe', providerId: 'cs_test_example' }
const pp = { ...cart, provider: 'paypal', providerId: 'PAYPALID' }
const buyer = {
  email: 'player@example.com', name: 'Example Buyer',
  address: '100 Example Lane\nUnit 7\nExample, CO 80817\nUS', amount: 7700, currency: 'USD'
}
const session = {
  id: card.providerId, livemode: false, status: 'complete', payment_status: 'paid',
  client_reference_id: cart.id, metadata: { order_id: cart.id }, mode: 'payment',
  amount_total: 7700, currency: 'usd', payment_intent: 'pi_example',
  customer_details: { email: buyer.email }, collected_information: { shipping_details: {
    name: buyer.name, address: { country: 'US', line1: '100 Example Lane', line2: 'Unit 7',
      city: 'Example', state: 'CO', postal_code: '80817' }
  } }
}
const paypalData = {
  id: pp.providerId, intent: 'CAPTURE', status: 'APPROVED', payer: { email_address: buyer.email },
  purchase_units: [{ custom_id: cart.id, reference_id: cart.id,
    amount: { value: '77.00', currency_code: 'USD' },
    shipping: { name: { full_name: buyer.name }, address: {
      country_code: 'US', address_line_1: '100 Example Lane', address_line_2: 'Unit 7',
      admin_area_2: 'Example', admin_area_1: 'CO', postal_code: '80817'
    } }
  }]
}
function captured() {
  const result = structuredClone(paypalData)
  result.status = 'COMPLETED'
  result.purchase_units[0].payments = { captures: [{
    id: 'CAPTUREID', status: 'COMPLETED', amount: { value: '77.00', currency_code: 'USD' }
  }] }
  return result
}
function mock(...replies) {
  const requests = []
  const client = providers(env, async (url, options) => {
    requests.push({ url, ...options })
    assert.ok(replies.length, 'unexpected request')
    const payload = replies.shift()
    return Response.json(payload)
  })
  return { client, requests }
}
const auth = { access_token: 'example', expires_in: 3600 }
const reject = /Payment provider verification failed/

test('incomplete credentials and mismatched modes fail closed', async () => {
  const off = providers({})
  assert.deepEqual(off.available, { stripe: false, paypal: false })
  assert.equal(providers({ ...env, PAYMENTS_MODE: 'live' }).available.stripe, false)
  assert.equal(providers({ ...env, PAYPAL_WEBHOOK_ID: '' }).available.paypal, false)
  assert.equal(providers({ ...env, STRIPE_WEBHOOK_SECRET: '' }).available.stripe, false)
  await assert.rejects(off.start(card), /unavailable/)
  await assert.rejects(off.confirm(pp), /unavailable/)
  const { client, requests } = mock()
  await assert.rejects(client.start({ ...card, amount: 500 }), reject)
  await assert.rejects(client.start({ ...pp, provider: 'constructor' }), /unavailable/)
  assert.equal(requests.length, 0)
})

test('hosted Stripe uses USD cents, a flat domestic rate and an idempotency key', async () => {
  const url = 'https://checkout.stripe.com/c/pay/example'
  const { client, requests } = mock({ id: card.providerId, livemode: false, url })
  assert.deepEqual(await client.start(card), { id: card.providerId, url })
  const [req] = requests
  assert.equal(req.url, 'https://api.stripe.com/v1/checkout/sessions')
  assert.equal(new Headers(req.headers).get('idempotency-key'), cart.id)
  const body = new URLSearchParams(req.body)
  assert.equal(body.get('shipping_address_collection[allowed_countries][0]'), 'US')
  assert.equal(body.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '700')
  assert.equal(body.get('line_items[1][price_data][unit_amount]'), '1000')
  assert.equal(body.get('success_url'), cart.returnUrl)
  await assert.rejects(mock({ ...session, url: 'https://other.example/' }).client.start(card), reject)
})

test('Stripe confirmation requires the specific paid session, exact amount, mode and shipping', async () => {
  const { client } = mock(session, { ...session, payment_status: 'unpaid' })
  assert.deepEqual(await client.confirm(card), { ...buyer, paymentId: 'pi_example' })
  assert.equal(await client.confirm(card), null)
  for (const bad of [{ livemode: true }, { amount_total: 800 }, { currency: 'eur' },
    { metadata: {} }, { id: 'cs_test_different' }, { client_reference_id: 'wrong' },
    { collected_information: null }, { customer_details: { email: 'bad' } }]) {
    await assert.rejects(mock({ ...session, ...bad }).client.confirm(card), reject)
  }
})

test('Stripe snapshot webhook requires a valid signature on the raw bytes', async () => {
  const { client } = mock()
  const stripe = new Stripe(env.STRIPE_SECRET_KEY)
  const payload = JSON.stringify({ type: 'checkout.session.completed', livemode: false, data: { object: session } })
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET })
  const headers = { 'stripe-signature': signature }
  assert.deepEqual(await client.webhook('stripe', Buffer.from(payload), headers), { providerId: card.providerId })
  await assert.rejects(client.webhook('stripe', Buffer.from(payload + ' '), headers), reject)
})

test('PayPal approval redirect pays for physical goods with shipping in USD', async () => {
  const url = 'https://www.sandbox.paypal.com/checkoutnow?token=PAYPALID'
  const { client, requests } = mock(auth, { id: pp.providerId, links: [{ rel: 'payer-action', href: url }] })
  assert.deepEqual(await client.start(pp), { id: pp.providerId, url })
  assert.equal(requests[0].url, 'https://api-m.sandbox.paypal.com/v1/oauth2/token')
  const data = JSON.parse(requests[1].body)
  const unit = data.purchase_units[0]
  assert.equal(unit.custom_id, cart.id)
  assert.equal(unit.amount.breakdown.shipping.value, '7.00')
  assert.equal(unit.amount.breakdown.item_total.value, '70.00')
  assert.equal(unit.items[1].quantity, '2')
  assert.equal(data.payment_source.paypal.experience_context.user_action, 'PAY_NOW')
  assert.equal(requests[1].headers['PayPal-Request-Id'], cart.id)
})

test('approved PayPal order is checked, captured once, then checked again', async () => {
  const { client, requests } = mock(auth, paypalData, {}, captured(), captured())
  for (let i = 0; i < 2; i++) assert.deepEqual(await client.confirm(pp), { ...buyer, paymentId: 'CAPTUREID' })
  const captures = requests.filter(r => r.url.endsWith('/capture'))
  assert.equal(captures.length, 1)
  assert.equal(captures[0].headers['PayPal-Request-Id'], 'capture-' + cart.id)
})

test('reject incorrect PayPal approval before attempting capture', async () => {
  for (const change of [
    unit => { unit.amount.value = '0.01' },
    unit => { unit.custom_id = 'other' },
    unit => { unit.shipping.address.country_code = 'CA' }
  ]) {
    const approval = structuredClone(paypalData)
    change(approval.purchase_units[0])
    const { client, requests } = mock(auth, approval)
    await assert.rejects(client.confirm(pp), reject)
    assert.deepEqual(requests.map(r => r.method), ['POST', 'GET'])
  }
})

test('PayPal missing approval, pending capture or incorrect re-check cannot authorize fulfillment', async () => {
  const pending = captured()
  pending.purchase_units[0].payments.captures[0].status = 'PENDING'
  const { client } = mock(auth, { ...paypalData, status: 'CREATED' }, pending)
  assert.equal(await client.confirm(pp), null)
  assert.equal(await client.confirm(pp), null)
  for (const change of [
    unit => { unit.shipping.address.country_code = 'CA' },
    unit => { unit.payments.captures[0].amount.currency_code = 'EUR' }
  ]) {
    const result = captured()
    change(result.purchase_units[0])
    await assert.rejects(mock(auth, paypalData, {}, result).client.confirm(pp), reject)
  }
})

test('PayPal webhooks are verified by the fixed verification endpoint before using order IDs', async () => {
  const headers = { 'paypal-cert-url': 'https://api.sandbox.paypal.com/v1/notifications/certs/CERT-example',
    'paypal-auth-algo': 'SHA256withRSA', 'paypal-transmission-id': 'example', 'paypal-transmission-sig': 'example',
    'paypal-transmission-time': new Date().toISOString() }
  const success = { verification_status: 'SUCCESS' }
  const { client, requests } = mock(auth, success, success, { verification_status: 'FAILURE' })
  const event = name => Buffer.from(JSON.stringify({ event_type: name, resource: {
    id: name.startsWith('CHECKOUT') ? pp.providerId : 'CAPTUREID',
    supplementary_data: { related_ids: { order_id: pp.providerId } }
  } }))
  for (const type of ['CHECKOUT.ORDER.APPROVED', 'PAYMENT.CAPTURE.COMPLETED']) {
    assert.deepEqual(await client.webhook('paypal', event(type), headers), { providerId: pp.providerId })
  }
  await assert.rejects(client.webhook('paypal', event('CHECKOUT.ORDER.APPROVED'), headers), reject)
  assert.equal(requests[1].url, 'https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature')
  assert.equal(JSON.parse(requests[1].body).webhook_id, env.PAYPAL_WEBHOOK_ID)
})
