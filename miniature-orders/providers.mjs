import Stripe from 'stripe'

// Never use the customer's browser, callback parameters or webhook payload as
// proof of payment. Both return paths re-fetch the stored provider order.
function check(ok) {
  if (!ok) throw new Error('Payment could not be verified')
}

const usd = cents => ({ currency_code: 'USD', value: (cents / 100).toFixed(2) })
const matches = (money, cents) => money?.currency_code === 'USD' && money.value === usd(cents).value
const stripeId = (id, live) => typeof id === 'string' &&
  new RegExp(live ? '^cs_live_[A-Za-z0-9]+$' : '^cs_test_[A-Za-z0-9]+$').test(id)
const paypalId = id => typeof id === 'string' && /^[A-Z0-9]{1,36}$/.test(id)

function contact(email, name, address) {
  const { country, line1, line2, city, state, postal_code: zip } = address
  check(typeof email === 'string' && email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email))
  check(country === 'US' && [name, line1, city, state, zip].every(v => typeof v === 'string' && v.trim()))
  check([name, line1, line2, city, state, zip].every(v => v == null || (typeof v === 'string' && !/[\x00-\x1f\x7f]/.test(v))))
  return { email, name, address: [line1, line2, city + ', ' + state + ' ' + zip, 'US'].filter(Boolean).join('\n') }
}

function hosted(id, url, host) {
  const target = new URL(url)
  check(target.origin === 'https://' + host && !target.username && !target.password)
  return { id, url: target.href }
}

// https://docs.stripe.com/tax/tax-codes
const physicalGoodsCode = 'txcd_99999999'
const shippingCode = 'txcd_92010001'

function stripeOrder(order, collectTax) {
  return {
    mode: 'payment', payment_method_types: ['card'], adaptive_pricing: { enabled: false },
    ...(collectTax && { automatic_tax: { enabled: true } }),
    client_reference_id: order.id, metadata: { order_id: order.id },
    payment_intent_data: { metadata: { order_id: order.id } },
    success_url: order.returnUrl, cancel_url: order.cancelUrl,
    shipping_address_collection: { allowed_countries: ['US'] },
    shipping_options: [{ shipping_rate_data: {
      type: 'fixed_amount', display_name: 'US shipping',
      ...(collectTax && { tax_behavior: 'exclusive', tax_code: shippingCode }),
      fixed_amount: { amount: order.shipping, currency: 'usd' }
    } }],
    line_items: order.items.map(({ name, unit, quantity }) => ({
      quantity, price_data: {
        currency: 'usd', unit_amount: unit,
        ...(collectTax && { tax_behavior: 'exclusive' }),
        product_data: { name, ...(collectTax && { tax_code: physicalGoodsCode }) }
      }
    }))
  }
}

// The order's stored amount already includes the flat shipping charge. Stripe
// includes shipping tax in the overall tax, so add it only once.
function stripeTotals(order, session, collectTax) {
  const { automatic_tax: automatic, total_details: details, shipping_cost: shipping } = session
  const tax = details?.amount_tax
  check(automatic?.enabled === collectTax && (collectTax ? automatic.status === 'complete' : tax === 0))
  check(Number.isSafeInteger(tax) && tax >= 0 && details.amount_discount === 0)
  check(Number.isSafeInteger(order.shipping) && order.shipping > 0 &&
    Number.isSafeInteger(order.amount) && order.amount > order.shipping &&
    session.amount_subtotal === order.amount - order.shipping &&
    shipping?.amount_subtotal === order.shipping && Number.isSafeInteger(shipping.amount_tax) &&
    shipping.amount_tax >= 0 && shipping.amount_tax <= tax &&
    shipping.amount_total === order.shipping + shipping.amount_tax &&
    // The shipping_cost object breaks out the fixed amount and any tax.
    // Check the summary against those verified amounts, never add it again.
    (details.amount_shipping === order.shipping || details.amount_shipping === shipping.amount_total))
  check(session.currency === 'usd' && Number.isSafeInteger(session.amount_total) &&
    session.amount_total === order.amount + tax)
  return { amount: session.amount_total, tax, currency: 'USD' }
}

function paypalOrder(order) {
  return {
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: order.id, custom_id: order.id,
      amount: { ...usd(order.amount), breakdown: {
        item_total: usd(order.amount - order.shipping), shipping: usd(order.shipping)
      } },
      items: order.items.map(({ name, unit, quantity }) => ({
        name, quantity: String(quantity), unit_amount: usd(unit), category: 'PHYSICAL_GOODS'
      }))
    }],
    payment_source: { paypal: { experience_context: {
      shipping_preference: 'GET_FROM_FILE', user_action: 'PAY_NOW',
      return_url: order.returnUrl, cancel_url: order.cancelUrl
    } } }
  }
}

function paypalDetails(order, data) {
  check(data.id === order.providerId && data.intent === 'CAPTURE' && data.purchase_units.length === 1)
  const [unit] = data.purchase_units
  check(unit.reference_id === order.id && unit.custom_id === order.id && matches(unit.amount, order.amount))
  const { address: a, name } = unit.shipping
  const buyer = contact(data.payer?.email_address || data.payment_source?.paypal?.email_address, name.full_name, {
    country: a.country_code, line1: a.address_line_1, line2: a.address_line_2,
    city: a.admin_area_2, state: a.admin_area_1, postal_code: a.postal_code
  })
  return { buyer, captures: unit.payments?.captures ?? [] }
}

export function providers(env = process.env, fetchImpl = fetch) {
  const live = env.PAYMENTS_MODE === 'live'
  const enabled = live || env.PAYMENTS_MODE === 'test'
  // Preserve the tax policy of each checkout across configuration changes.
  const stripeTax = order => order.stripeTax ?? (env.STRIPE_TAX_ENABLED === 'true')
  const available = Object.freeze({
    stripe: enabled && (live ? /^(sk|rk)_live_\S+$/ : /^(sk|rk)_test_\S+$/).test(env.STRIPE_SECRET_KEY)
      && /^whsec_\S+$/.test(env.STRIPE_WEBHOOK_SECRET),
    paypal: enabled && [env.PAYPAL_CLIENT_ID, env.PAYPAL_CLIENT_SECRET, env.PAYPAL_WEBHOOK_ID]
      .every(s => typeof s === 'string' && /^\S+$/.test(s))
  })
  const stripe = available.stripe && new Stripe(env.STRIPE_SECRET_KEY, {
    httpClient: Stripe.createFetchHttpClient(fetchImpl), maxNetworkRetries: 1, timeout: 10000
  })
  const paypalHost = live ? 'paypal.com' : 'sandbox.paypal.com'
  const paypalBase = 'https://api-m.' + paypalHost
  let token, expiresAt = 0
  async function request(path, options) {
    const response = await fetchImpl(paypalBase + path, {
      ...options, redirect: 'error', signal: AbortSignal.timeout(10000)
    })
    check(response.ok)
    return response.json()
  }
  async function paypal(path, body, requestId) {
    if (!token || Date.now() >= expiresAt) {
      const basic = Buffer.from(env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_CLIENT_SECRET).toString('base64')
      const auth = await request('/v1/oauth2/token', {
        method: 'POST', headers: { Authorization: 'Basic ' + basic, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=client_credentials'
      })
      check(auth.access_token && Number.isFinite(auth.expires_in))
      token = auth.access_token
      expiresAt = Date.now() + (auth.expires_in - 60) * 1000
    }
    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
    if (requestId) headers['PayPal-Request-Id'] = requestId
    return request(path, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) })
  }

  async function start(order) {
    check(order.items.length && Number.isSafeInteger(order.amount) && order.amount > 0 &&
      order.items.every(i => Number.isSafeInteger(i.unit) && i.unit > 0 && Number.isSafeInteger(i.quantity) && i.quantity > 0) &&
      order.items.reduce((total, i) => total + i.quantity * i.unit, order.shipping) === order.amount)
    if (order.provider === 'stripe') {
      const collectTax = stripeTax(order)
      check(typeof collectTax === 'boolean')
      const session = await stripe.checkout.sessions.create(stripeOrder(order, collectTax), { idempotencyKey: order.id })
      check(session.livemode === live && stripeId(session.id, live))
      if (collectTax) check(session.automatic_tax?.enabled === true)
      return hosted(session.id, session.url, 'checkout.stripe.com')
    }
    const data = await paypal('/v2/checkout/orders', paypalOrder(order), order.id)
    check(paypalId(data.id))
    const link = data.links.find(l => ['payer-action', 'approve'].includes(l.rel))
    return hosted(data.id, link.href, 'www.' + paypalHost)
  }

  async function confirm(order) {
    const result = { amount: order.amount, currency: 'USD' }
    if (order.provider === 'stripe') {
      check(stripeId(order.providerId, live))
      const session = await stripe.checkout.sessions.retrieve(order.providerId)
      check(session.id === order.providerId && session.livemode === live && session.mode === 'payment' &&
        session.client_reference_id === order.id && session.metadata?.order_id === order.id)
      if (session.status !== 'complete' || session.payment_status !== 'paid') return null
      check(typeof session.payment_intent === 'string' && /^pi_[A-Za-z0-9]+$/.test(session.payment_intent))
      const totals = stripeTotals(order, session, stripeTax(order))
      const ship = session.collected_information.shipping_details
      return { ...totals, paymentId: session.payment_intent, ...contact(session.customer_details.email, ship.name, ship.address) }
    }

    check(paypalId(order.providerId))
    const path = '/v2/checkout/orders/' + order.providerId
    let data = await paypal(path)
    if (data.status === 'APPROVED') {
      // Verify the domestic address and server price BEFORE capture. The same
      // request ID covers races between return, webhook and a network retry.
      const { captures } = paypalDetails(order, data)
      if (captures.length) return null
      await paypal(path + '/capture', {}, 'capture-' + order.id)
      data = await paypal(path)
    }
    if (data.status !== 'COMPLETED') return null
    const { buyer, captures } = paypalDetails(order, data)
    if (captures.length !== 1 || captures[0].status !== 'COMPLETED') return null
    const [capture] = captures
    check(paypalId(capture.id) && matches(capture.amount, order.amount) && capture.final_capture !== false)
    return { ...result, paymentId: capture.id, ...buyer }
  }

  async function webhook(provider, raw, headers) {
    check(Buffer.isBuffer(raw))
    const header = key => headers.get?.(key) ?? headers[key]
    if (provider === 'stripe') {
      const event = stripe.webhooks.constructEvent(raw, header('stripe-signature'), env.STRIPE_WEBHOOK_SECRET)
      check(event.livemode === live)
      if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) return null
      check(stripeId(event.data.object.id, live))
      return { providerId: event.data.object.id }
    }
    const event = JSON.parse(raw.toString('utf8'))
    const inputs = { webhook_id: env.PAYPAL_WEBHOOK_ID, webhook_event: event }
    for (const key of ['auth_algo', 'cert_url', 'transmission_id', 'transmission_sig', 'transmission_time']) {
      inputs[key] = header('paypal-' + key.replace('_', '-'))
      check(typeof inputs[key] === 'string' && inputs[key].length)
    }
    // Only PayPal's verification service receives the supplied certificate URL.
    const cert = new URL(inputs.cert_url)
    check(['https://api.', 'https://api-m.'].some(prefix => cert.origin === prefix + paypalHost))
    const verification = await paypal('/v1/notifications/verify-webhook-signature', inputs)
    check(verification.verification_status === 'SUCCESS')
    let id
    if (event.event_type === 'CHECKOUT.ORDER.APPROVED') id = event.resource.id
    else if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED') id = event.resource.supplementary_data?.related_ids?.order_id
    else return null
    check(paypalId(id))
    return { providerId: id }
  }

  // Avoid surfacing API credentials, customer data or processor responses.
  const guarded = fn => async (...args) => {
    const provider = fn === webhook ? args[0] : args[0]?.provider
    if (!Object.hasOwn(available, provider) || available[provider] !== true) throw new Error('Payment method unavailable')
    try { return await fn(...args) }
    catch { throw new Error('Payment provider verification failed') }
  }
  return { available, start: guarded(start), confirm: guarded(confirm), webhook: guarded(webhook) }
}
