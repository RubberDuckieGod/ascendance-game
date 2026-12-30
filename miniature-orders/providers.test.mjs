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
  automatic_tax: { enabled: false, status: null }, amount_subtotal: 7000,
  total_details: { amount_tax: 0, amount_shipping: 700, amount_discount: 0 },
  shipping_cost: { amount_subtotal: 700, amount_tax: 0, amount_total: 700 },
  amount_total: 7700, currency: 'usd', payment_intent: 'pi_example',
  customer_details: { email: buyer.email }, collected_information: { shipping_details: {
    name: buyer.name, address: { country: 'US', line1: '100 Example Lane', line2: 'Unit 7',
      city: 'Example', state: 'CO', postal_code: '80817' }
  } }
}
const taxed = {
  ...session, amount_total: 8316, automatic_tax: { enabled: true, status: 'complete' },
  total_details: { amount_tax: 616, amount_shipping: 700, amount_discount: 0 },
  shipping_cost: { amount_subtotal: 700, amount_tax: 56, amount_total: 756 }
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
function merchant(settings, ...replies) {
  const requests = []
  const client = providers(settings, async (url, options) => {
    requests.push({ url, ...options })
    assert.ok(replies.length, 'unexpected request')
    const payload = replies.shift()
    return Response.json(payload)
  })
  return { client, requests }
}
const mock = (...replies) => merchant(env, ...replies)
const withTax = (...replies) => merchant({ ...env, STRIPE_TAX_ENABLED: 'true' }, ...replies)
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
  assert.equal(body.has('automatic_tax[enabled]'), false)
  assert.equal(body.get('success_url'), cart.returnUrl)
  await assert.rejects(mock({ ...session, url: 'https://other.example/' }).client.start(card), reject)
})

test('Stripe Tax uses exclusive prices and a separate shipping rate for physical US orders', async () => {
  const url = 'https://checkout.stripe.com/c/pay/example'
  const created = { id: card.providerId, livemode: false, url, automatic_tax: { enabled: true } }
  const { client, requests } = withTax(created)
  assert.deepEqual(await client.start(card), { id: card.providerId, url })
  const body = new URLSearchParams(requests[0].body)
  assert.equal(body.get('automatic_tax[enabled]'), 'true')
  assert.equal(body.get('shipping_address_collection[allowed_countries][0]'), 'US')
  assert.equal(body.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '700')
  assert.equal(body.get('shipping_options[0][shipping_rate_data][tax_behavior]'), 'exclusive')
  assert.equal(body.get('shipping_options[0][shipping_rate_data][tax_code]'), 'txcd_92010001')
  for (const [i,item] of card.items.entries()) {
    const prefix = 'line_items[' + i + '][price_data]'
    assert.equal(body.get(prefix + '[tax_behavior]'), 'exclusive')
    assert.equal(body.get(prefix + '[product_data][tax_code]'), 'txcd_99999999')
    assert.equal(body.get(prefix + '[unit_amount]'), String(item.unit))
    assert.equal(body.get(prefix + '[currency]'), 'usd')
  }
  await assert.rejects(withTax({ ...created, automatic_tax: { enabled: false } }).client.start(card), reject)
  await assert.rejects(withTax({ ...created, automatic_tax: undefined }).client.start(card), reject)
})

test('Stripe confirmation requires the specific paid session, exact amount, mode and shipping', async () => {
  const { client } = mock(session, { ...session, payment_status: 'unpaid' })
  assert.deepEqual(await client.confirm(card), { ...buyer, paymentId: 'pi_example', tax: 0 })
  assert.equal(await client.confirm(card), null)
  for (const bad of [{ livemode: true }, { amount_total: 800 }, { currency: 'eur' },
    { metadata: {} }, { id: 'cs_test_different' }, { client_reference_id: 'wrong' },
    { collected_information: null }, { customer_details: { email: 'bad' } }]) {
    await assert.rejects(mock({ ...session, ...bad }).client.confirm(card), reject)
  }
})

test('Stripe Tax accepts zero tax, taxable items and taxed shipping without double counting', async () => {
  const noTax = { ...session, automatic_tax: taxed.automatic_tax }
  const itemsOnly = { ...taxed, shipping_cost: session.shipping_cost,
    total_details: { ...taxed.total_details, amount_tax: 560 }, amount_total: 8260 }
  const { client } = withTax(noTax, itemsOnly, taxed, { ...taxed, payment_status: 'unpaid' })
  for (const tax of [0, 560, 616]) {
    assert.deepEqual(await client.confirm(card), { ...buyer, tax, amount: cart.amount + tax, paymentId: 'pi_example' })
  }
  assert.equal(await client.confirm(card), null)
  const withShippingTax = { ...taxed, total_details: { ...taxed.total_details, amount_shipping:756 } }
  assert.equal((await withTax(withShippingTax).client.confirm(card)).amount,8316)
})

test('persisted Stripe tax policy survives a change of server settings', async () => {
  const old = { ...card, stripeTax: false }
  const current = { ...card, stripeTax: true }
  const { client } = withTax(session, taxed, session)
  assert.equal((await client.confirm(old)).tax, 0)
  await assert.rejects(client.confirm(old), reject)
  await assert.rejects(client.confirm(current), reject)
  assert.equal((await mock(taxed).client.confirm(current)).tax, 616)
  await assert.rejects(mock({ ...session, amount_total: taxed.amount_total,
    total_details: taxed.total_details }).client.confirm(old), reject)
})

test('Stripe Tax rejects malformed or inconsistent paid totals and incomplete calculations', async () => {
  const details = change => ({ total_details: { ...taxed.total_details, ...change } })
  const shipping = change => ({ shipping_cost: { ...taxed.shipping_cost, ...change } })
  for (const bad of [
    { automatic_tax: undefined }, { automatic_tax: { enabled: false, status: 'complete' } },
    { automatic_tax: { enabled: true, status: 'failed' } },
    { automatic_tax: { enabled: true, status: 'requires_location_inputs' } },
    { automatic_tax: { enabled: true, status: null } },
    { amount_total: 7700 }, { amount_total: 8372 }, { amount_subtotal: 7001 },
    { total_details: null }, { shipping_cost: null }, { currency: 'eur' },
    details({ amount_discount: 100 }), details({ amount_tax: 617 }),
    details({ amount_shipping: 650 }), details({ amount_tax: '616' }),
    { ...details({ amount_tax: -1 }), amount_total: 7699 },
    { ...details({ amount_tax: 616.5 }), amount_total: 8316.5 },
    { ...details({ amount_tax: Number.MAX_SAFE_INTEGER }), amount_total: Number.MAX_SAFE_INTEGER+7700 },
    shipping({ amount_subtotal: 701 }), shipping({ amount_total: 700 }),
    shipping({ amount_tax: 617, amount_total: 1317 }), shipping({ amount_tax: -1, amount_total: 699 }),
    shipping({ amount_tax: 0.5, amount_total: 700.5 }),
    { amount_subtotal: 7100, ...details({ amount_discount: 100 }) }
  ]) {
    await assert.rejects(withTax({ ...taxed, ...bad }).client.confirm(card), reject)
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
