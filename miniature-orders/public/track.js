'use strict';
const $ = id => document.getElementById(id);
const usd = cents => '$' + (cents / 100).toFixed(2);
const date = iso => new Date(iso).toLocaleString('en-US', {dateStyle:'medium', timeStyle:'short'});
function el(tag, label, cls = '') {
  const node = document.createElement(tag);
  node.textContent = label;
  node.className = cls;
  return node;
}
function report(message = '', error = false, id = 'notice') {
  $(id).textContent = message;
  $(id).classList.toggle('error', error);
}
function receipt(order) {
  $('placed').textContent = date(order.created) + ' · ' + (order.provider === 'paypal' ? 'PayPal' : 'Stripe');
  $('amount').textContent = usd(order.amount);
  $('items').replaceChildren();
  function line(title, cents) {
    const li = el('li', title);
    li.append(el('span', usd(cents)));
    $('items').append(li);
  }
  let subtotal = 0;
  for (const item of order.items) {
    line(item.quantity + ' × ' + item.name, item.quantity * item.unit);
    subtotal += item.quantity * item.unit;
  }
  const tax = order.tax ?? 0;
  const shipping = order.shipping ?? (order.amount - subtotal - tax);
  line('Shipping', shipping);
  line('Sales tax', tax);
}

const summaries = {
  Paid:'Payment confirmed. The workshop has your order.',
  Printing:'The workshop is printing your miniatures in resin.',
  Painting:'Your miniatures are being painted by hand.',
  Packing:'The workshop is packing your miniatures for shipping.',
  Shipped:'Your order is on its way.',
  Delivered:'Your order is marked delivered. Contact the workshop if it hasn’t arrived.',
  'On hold':'The workshop has paused your order. Check the message below or contact the shop for details.'
};

function show(order) {
  $('heading').textContent = 'Order ' + order.number;
  $('stage').textContent = order.status;
  $('updated').textContent = 'Updated ' + date(order.updated);
  $('summary').textContent = summaries[order.status] || '';
  $('note').textContent = order.note;
  $('tracking').textContent = order.tracking;
  $('message').hidden = !order.note;
  $('shipping').hidden = !order.tracking;
  receipt(order);
  for (const key of ['details','copy','bookmark','again']) $(key).hidden = false;
}

let timer;
async function check(attempt = 0) {
  clearTimeout(timer);
  const token = location.hash.slice(1).split(/[?&]/,1)[0];
  if (!token) {
    report('Open the full private link from your order confirmation. Contact the workshop if you need a new link.',true);
    return;
  }
  $('refresh').hidden = $('bookmark').hidden = false;
  $('refresh').disabled = true;
  report('Checking your order…');
  try {
    const response = await fetch('/api/track', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({token}),
      cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(65000)
    });
    if (response.status === 202) {
      const wait = [2500,4000,6000,9000,15000][attempt];
      if (wait) timer = setTimeout(() => check(attempt + 1), wait);
      report(wait ? 'Waiting for payment confirmation. We’ll check again automatically.' :
        'Payment hasn’t been confirmed yet. Please check again in a few minutes before placing another order.');
    } else if (!response.ok) {
      report([400,403,404].includes(response.status) ?
        'This link didn’t open an order. Check the full link or contact the workshop.' :
        'The workshop is temporarily unavailable. Check again in a few minutes.',true);
    } else {
      const {order,mode} = await response.json();
      $('testMode').hidden = mode !== 'test';
      show(order);
      report();
    }
  } catch {
    report('Could not check your order. Please try again before placing another order.',true);
  } finally { $('refresh').disabled = false; }
}
$('refresh').onclick = () => check();
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(location.origin + '/track' + location.hash); report('Private link copied.'); }
  catch { report('Copy the full address from your browser.',true); }
};
window.addEventListener('hashchange',() => location.reload());
check();
