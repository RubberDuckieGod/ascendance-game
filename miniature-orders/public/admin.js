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
  return {subtotal, shipping, tax};
}

const orders = new Map();
let current, next, emailEnabled, busy = false;
const statuses = ['Paid','Printing','Painting','Packing','Shipped','Delivered','On hold'];
for (const value of statuses) {
  $('filter').add(new Option(value, value));
  $('status').add(new Option(value, value));
}

async function request(url, body) {
  const res = await fetch(url, {
    cache:'no-store', credentials:'same-origin', signal:AbortSignal.timeout(65000),
    ...(body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  });
  if (!res.ok) throw res.status;
  if (url.startsWith('/api/orders') || url === '/api/gmail/start') return res.json();
}

const guide = 'https://ascendance-box-guide.onrender.com';
const dialog = $('paintWindow');
let paintTimer, activeReference;
function forgetReference() {
  clearTimeout(paintTimer);
  activeReference = null;
  $('paintFrame').replaceChildren();
  $('paintTitle').textContent = $('paintLoading').textContent = '';
}
dialog.onclose = forgetReference;
$('closePaint').onclick = () => dialog.close();
window.addEventListener('message', event => {
  const ref = activeReference;
  if (!dialog.open || !ref || ref.order !== current || event.origin !== guide ||
      event.source !== ref.frame.contentWindow) return;
  // A keystroke in the embedded studio does not bubble to the outer dialog.
  if (event.data?.type === 'paint-close') return dialog.close();
  if (event.data?.type !== 'paint-ready') return;
  clearTimeout(paintTimer);
  // The studio receives drawing instructions only. Customer and payment
  // records never enter the embedded page or its URL.
  event.source.postMessage({type:'paint-reference', paint:ref.paint}, guide);
  $('paintLoading').textContent = '';
});
async function getReference(download) {
  const order = current;
  if (busy || !order?.customHeroes?.length) return;
  lock(true);
  report('Opening paint references…',false,'paintStatus');
  try {
    const {paint} = await request('/api/orders/' + encodeURIComponent(order.id) + '/paint');
    if (current !== order) return;
    if (!Array.isArray(paint) || !paint.length) throw new Error('Missing paint');
    if (download) {
      const link = el('a','');
      link.download = order.number + '-paint.json';
      link.href = URL.createObjectURL(new Blob([JSON.stringify({paint})], {type:'application/json'}));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } else {
      const frame = el('iframe','');
      frame.title = 'Custom paint for ' + order.number;
      frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads');
      frame.referrerPolicy = 'no-referrer';
      frame.src = guide + '/paint.html?workshop=1';
      $('paintTitle').textContent = 'Custom paint · ' + order.number;
      $('paintLoading').textContent = 'Opening the paint studio…';
      activeReference = {frame,paint,order};
      dialog.showModal();
      $('paintFrame').replaceChildren(frame);
      paintTimer = setTimeout(() => {
        $('paintLoading').textContent = 'The studio did not respond. Close this window to retry or download the references.';
      }, 18000);
    }
    report('',false,'paintStatus');
  } catch (code) {
    if (code === 401) signedOut('Your session expired. Sign in to open paint references.');
    else report('Unable to open these paint references. Refresh orders and try again.',true,'paintStatus');
  } finally { lock(false); }
}
$('viewPaint').onclick = () => getReference(false);
$('getPaint').onclick = () => getReference(true);

let mayConnect = false;
let gmailReturn = new URLSearchParams(location.search).get('gmail');
function renderSender({gmail,owner}) {
  const connected = gmail === 'connected';
  mayConnect = owner === true && (connected || gmail === 'available');
  $('sender').hidden = false;
  $('gmail').hidden = owner !== true;
  $('gmail').textContent = connected ? 'Reconnect Gmail' : 'Connect Gmail';
  $('gmailSetup').hidden = owner !== true || gmail !== 'unconfigured';
  $('gmailSetup').open = !$('gmailSetup').hidden;
  $('callback').textContent = location.origin + '/oauth/google';
  $('senderInfo').textContent = connected ? 'Connected to twocoppergoblins@gmail.com' :
    'Gmail is disconnected. ' + (owner ? 'Connect twocoppergoblins@gmail.com to send order updates.' :
    'Ask the shop owner to connect twocoppergoblins@gmail.com.');
  if (gmailReturn) {
    if (gmailReturn === 'connected' && connected) report('Gmail connected. You can email customers from their orders.');
    else if (gmailReturn === 'error' || gmailReturn === 'connected')
      report('Gmail could not be connected. Check the Google account and try again.',true);
    gmailReturn = null;
    history.replaceState(null,'','/admin');
  }
}

$('gmail').onclick = async () => {
  if (busy || !mayConnect || !canLeave()) return;
  lock(true);
  report('Opening Google sign-in…');
  try {
    const {url} = await request('/api/gmail/start',{});
    const target = new URL(url);
    if (target.origin !== 'https://accounts.google.com' || target.username || target.password)
      throw new Error('Unexpected Google sign-in address');
    location.assign(target.href);
  } catch (code) {
    lock(false);
    if (code === 401) signedOut('Sign in again to connect Gmail.');
    else report('Could not open Google sign-in. Check the shop’s Gmail settings and try again.',true);
  }
};

function lock(value) {
  busy = value;
  $('gmail').disabled = value || !mayConnect;
  for (const id of ['refresh','logout','signIn','more','fields','back','viewPaint','getPaint']) $(id).disabled = value;
}

function clearDetail() {
  current = null;
  if (dialog.open) dialog.close();
  forgetReference();
  $('custom').hidden = true;
  $('customNames').textContent = $('paintStatus').textContent = '';
  $('detail').hidden = true;
  $('desk').classList.remove('viewing');
  $('prompt').hidden = false;
  $('editor').reset();
  for (const id of ['number','current','placed','name','email','address','amount','items','last','feedback']) $(id).replaceChildren();
  $('draft').removeAttribute('href');
  $('draft').hidden = true;
}

function signedOut(message = '', error = false) {
  orders.clear();
  $('testMode').hidden = $('sender').hidden = $('gmail').hidden = true;
  $('senderInfo').textContent = '';
  mayConnect = false;
  clearDetail();
  $('list').replaceChildren();
  $('query').value = $('filter').value = $('password').value = '';
  $('desk').hidden = $('refresh').hidden = $('logout').hidden = true;
  $('login').hidden = false;
  report(message, error);
  $('password').focus();
}

function renderList() {
  const query = $('query').value.trim().toLowerCase();
  const filter = $('filter').value;
  const list = $('list');
  list.replaceChildren();
  for (const o of orders.values()) {
    if (filter && o.status !== filter) continue;
    if (![o.number,o.name,o.email].join(' ').toLowerCase().includes(query)) continue;
    const li = el('li',''), row = el('button','','row');
    row.setAttribute('aria-current', String(o === current));
    const title = el('span','','spread'), info = el('span','','spread'), status = el('span',o.status,'badge');
    status.dataset.stage = o.status;
    title.append(el('strong',o.name), status);
    info.append(el('small',o.number + ' · ' + date(o.created)), el('span',usd(o.amount)));
    row.append(title,info);
    if (o.customHeroes?.length) row.append(el('small','Custom paint · ' + o.customHeroes.length,'customMark'));
    row.onclick = () => {
      if (busy || o === current || !canLeave()) return;
      show(o);
      $('number').focus({preventScroll:true});
      $('detail').scrollIntoView({block:'nearest'});
    };
    li.append(row);
    list.append(li);
  }
  $('count').textContent = orders.size ? list.children.length + ' of ' + orders.size + ' loaded orders' : 'No paid orders yet.';
  $('more').hidden = !next;
}

function changed() {
  return current && ['status','note','tracking'].some(k => $(k).value.trim() !== (current[k] || ''));
}
function canLeave() {
  return !changed() || confirm('Discard unsaved changes to order ' + current.number + '?');
}
function updateButton() {
  const notify = emailEnabled && $('notify').checked;
  $('save').textContent = notify ? (changed() ? 'Save and email customer' : 'Email saved update') : 'Save update';
  $('save').disabled = !changed() && (!notify || current.notified);
  $('draft').hidden = emailEnabled || changed() || !$('draft').hasAttribute('href');
}
function show(o) {
  current = o;
  $('desk').classList.add('viewing');
  $('prompt').hidden = true;
  $('detail').hidden = false;
  $('number').textContent = 'Order ' + o.number;
  $('current').textContent = $('current').dataset.stage = o.status;
  for (const key of ['name','email','address']) $(key).textContent = o[key];
  for (const key of ['status','note','tracking']) $(key).value = o[key] || '';
  const {subtotal, shipping, tax} = receipt(o);
  $('custom').hidden = !o.customHeroes?.length;
  $('customNames').textContent = (o.customHeroes || []).join(', ');
  report('',false,'paintStatus');
  $('notify').checked = false;
  $('notifyLabel').hidden = !emailEnabled;
  $('last').textContent = 'Updated ' + date(o.updated) + ' · ' +
    (o.notified ? 'Update emailed' : emailEnabled ? 'Update not emailed' : 'Use an email draft to notify the customer.');
  $('copy').hidden = !o.trackUrl;
  const totals = ['Miniatures ' + usd(subtotal), 'Shipping ' + usd(shipping), 'Sales tax ' + usd(tax),
    'Paid in USD ' + usd(o.amount)].join('\r\n');
  const body = ['Hello ' + o.name + ',', 'Your miniature order ' + o.number + ' is now marked ' + o.status + '.',
    o.note, o.tracking && 'Tracking number ' + o.tracking, totals, o.trackUrl, 'The Two Copper Goblins'].filter(Boolean).join('\r\n\r\n');
  $('draft').removeAttribute('href');
  if (!emailEnabled && /^[^\s@?&#%,;:<>]+@[a-z0-9.-]+$/i.test(o.email)) {
    $('draft').href = 'mailto:' + encodeURIComponent(o.email).replace('%40','@') +
      '?subject=' + encodeURIComponent('Ascendance order ' + o.number) + '&body=' + encodeURIComponent(body);
  }
  report('',false,'feedback');
  updateButton();
  renderList();
}

async function load(older = false) {
  if (busy || (!older && !canLeave())) return;
  lock(true);
  report('Loading orders…');
  try {
    const result = await request('/api/orders' + (older ? '?before=' + encodeURIComponent(next) : ''));
    if (!older) {
      orders.clear();
      clearDetail();
    }
    next = result.next;
    emailEnabled = result.emailEnabled;
    $('testMode').hidden = result.mode !== 'test';
    for (const o of result.orders) orders.set(o.id, o);
    $('login').hidden = true;
    $('desk').hidden = $('logout').hidden = $('refresh').hidden = false;
    report();
    renderSender(result);
    renderList();
  } catch (code) {
    if (code === 401) signedOut($('desk').hidden ? '' : 'Sign in again to continue.');
    else {
      report(code === 503 ? 'The shop still needs to be configured. Try again after setup.' : 'Could not load orders. Please refresh.', true);
      $('refresh').hidden = false;
    }
  } finally { lock(false); }
}

$('login').onsubmit = async event => {
  event.preventDefault();
  if (busy) return;
  lock(true);
  try {
    await request('/api/login',{password:$('password').value});
    $('password').value = '';
  } catch (code) {
    signedOut(code === 429 ? 'Too many attempts. Wait before signing in again.' :
      code === 503 ? 'Shop access still needs to be configured.' :
      code === 401 ? 'Check the shop password and try again.' : 'Could not sign in. Please try again.',true);
    return;
  } finally { lock(false); }
  await load();
};
$('logout').onclick = async () => {
  if (busy || !canLeave()) return;
  lock(true);
  signedOut('Signing out…');
  try { await request('/api/logout',{}); report('Signed out.'); }
  catch { report('Could not confirm sign out. Refresh this page and try again.',true); }
  finally { lock(false); }
};
$('refresh').onclick = () => load();
$('more').onclick = () => load(true);
$('query').oninput = $('filter').onchange = renderList;
$('back').onclick = () => {
  if (busy || !canLeave()) return;
  clearDetail();
  renderList();
  $('query').focus();
};
$('editor').oninput = () => { report('',false,'feedback'); updateButton(); };
$('editor').onsubmit = async event => {
  event.preventDefault();
  if (busy || !current || $('save').disabled) return;
  const notify = emailEnabled && $('notify').checked;
  const body = {status:$('status').value, note:$('note').value.trim(), tracking:$('tracking').value.trim(), updated:current.updated, notify};
  lock(true);
  report('Updating order…',false,'feedback');
  try {
    const {order,sent} = await request('/api/orders/' + encodeURIComponent(current.id),body);
    orders.set(order.id,order);
    show(order);
    if (notify && !sent) {
      $('notify').checked = true;
      updateButton();
      report('Order saved. The email failed. Try emailing the saved update again.',true,'feedback');
    } else report(sent ? 'Order saved and email sent.' : 'Order page updated.',false,'feedback');
  } catch (code) {
    if (code === 401) return signedOut('Your session expired. Sign in and check this order before trying again.');
    report(code === 409 ? 'Someone else changed this order. Refresh orders before editing again.' :
      code === 400 ? 'Check the status, tracking number and message.' :
      'Could not confirm the update. Refresh orders to check before retrying.',true,'feedback');
  } finally { lock(false); }
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(current.trackUrl); report('Tracking link copied.',false,'feedback'); }
  catch { report('Copy this private link for the customer. ' + current.trackUrl,false,'feedback'); }
};
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
load();
