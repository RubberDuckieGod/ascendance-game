// The Hall reads confirmed death receipts and sends only authorized epitaph edits.
(() => {
 'use strict';

 const game = () => typeof g === 'undefined' ? null : g;
 const rules = () => window.ascMasterworksRemembrance1061;
 const preparation = () => window.ascMasterworksDowntime1061;
 const room = () => typeof mpRoom === 'undefined' ? '' : String(mpRoom || '');
 const remote = () => typeof mpMode !== 'undefined' && mpMode === 'remote' && !!room();
 const scope = () => JSON.stringify([room(), game()?.campaign?.instanceId32537]);
 const available = () => window.ascMasterworksDowntimeCapability1061?.enabled(game()) === true && !!rules();
 const name = hero => typeof heroDisplayName === 'function' ? heroDisplayName(hero) : hero;
 let dialog, body, status, opener, openedScope, edit, pending, signature = '', queued = false;

 function element(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = String(text);
  return node;
 }

 function button(text, action) {
  const node = element('button', text);
  node.type = 'button';
  node.onclick = action;
  return node;
 }

 function editingHero() {
  const state = game(), campaign = state?.campaign;
  if (!available() || campaign?.downtime !== true || campaign.campaignEnded || !preparation()) return null;
  const hero = typeof controlledHero === 'function' ? controlledHero() : state.activeHero;
  if (!window.ascHealingSummonsRules33627?.alive(state, hero) || campaign.heroFates?.[hero]?.status === 'Downed' ||
      (typeof mpCanControl === 'function' && !mpCanControl(hero))) return null;
  if (remote() && (typeof mpConnected !== 'function' || !mpConnected() || !mpJoinReady || !window.ascDowntime33622?.requestEpitaph)) return null;
  return hero;
 }

 function setStatus(text) {
  if (status) status.textContent = text;
 }

 function makeDialog() {
  if (dialog) return;
  dialog = element('dialog');
  dialog.className = 'remembrance-dialog1061';
  dialog.setAttribute('aria-labelledby', 'remembrance-title1061');
  const header = element('header'), title = element('h2', 'Hall of Remembrance');
  title.id = 'remembrance-title1061';
  const close = button('Close', () => dialog.close());
  close.autofocus = true;
  header.append(title, close);
  body = element('div');
  body.className = 'remembrance-body1061';
  status = element('div');
  status.className = 'remembrance-status1061';
  status.setAttribute('role', 'status');
  dialog.append(header, body, status);
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
   edit = null;
   signature = '';
   if (opener?.isConnected) opener.focus({preventScroll: true});
   opener = null;
   openedScope = null;
  });
 }

 async function save(session) {
  if (pending || edit !== session || !editingHero() || scope() !== session.scope) return;
  const choice = {token: session.token, receiptKey: session.receiptKey, text: session.text};
  pending = session;
  setStatus('Saving epitaph…');
  refreshDialog();
  let result;
  try {
   if (remote()) result = await window.ascDowntime33622.requestEpitaph(session.hero, choice);
   else {
    result = rules().editEpitaph(game(), session.hero, choice);
    if (result?.changed) {
     if (typeof render === 'function') render();
     if (typeof mpScheduleState === 'function') mpScheduleState();
    }
   }
  } catch (_) {
   result = {error: 'The epitaph could not be saved. Try again.'};
  }
  pending = null;
  if (!dialog?.open || session.scope !== scope()) return;
  if (result?.error || result?.pending) setStatus(result.error || 'Wait for the current Downtime choice.');
  else {
   edit = null;
   setStatus('Epitaph saved.');
  }
  refreshDialog();
 }

 function editor(node) {
  const session = edit;
  const form = element('form'), label = element('label', 'Epitaph'), text = element('textarea');
  text.rows = 3;
  text.value = session.text;
  text.oninput = () => {session.text = text.value;};
  text.disabled = !!pending;
  label.append(text);
  const submit = element('button', 'Save epitaph');
  submit.type = 'submit';
  submit.disabled = !!pending;
  const cancel = button('Cancel', () => {edit = null; setStatus(''); refreshDialog();});
  cancel.disabled = !!pending;
  form.onsubmit = event => {event.preventDefault(); void save(session);};
  form.append(label, submit, cancel);
  node.append(form);
  return text;
 }

 function renderMemorial(row, hero) {
  const card = element('article');
  card.append(element('h3', name(row.hero)));
  const fields = [
   ['Level', row.level], ['XP', row.xp],
   ['Completed Quests', row.completedQuests?.length ? row.completedQuests.join(', ') : null],
   ['Quest', row.quest], ['Campaign Day', row.day], ['Date', row.date ?? row.at],
   ['Cause', row.cause], ['Location', row.locationKey],
  ];
  const details = element('dl');
  for (const [label, value] of fields) if (value != null) details.append(element('dt', label), element('dd', value));
  if (details.childElementCount) card.append(details);
  if (row.recovered?.length) {
   const items = element('ul');
   for (const {item} of row.recovered) {
    const title = window.ascMerchantTerrainRules33627?.definition(item.id, item.kind)?.name || item.id;
    items.append(element('li', `${item.qty} × ${title}`));
   }
   card.append(element('h4', 'Items recovered'), items);
  }
  if (row.epitaph?.text) card.append(element('blockquote', row.epitaph.text));
  if (hero && edit?.receiptKey === row.receiptKey) return {card, text: editor(card)};
  if (hero) {
   const change = button(row.epitaph?.text ? 'Edit epitaph' : 'Add epitaph', () => {
    edit = {scope: scope(), hero, receiptKey: row.receiptKey, token: preparation().token(game()), text: row.epitaph?.text || ''};
    setStatus('');
    refreshDialog(true);
   });
   change.disabled = !!pending;
   card.append(change);
  }
  return {card};
 }

 function refreshDialog(focusEditor = false) {
  if (!dialog?.open) return;
  if (!available() || scope() !== openedScope) {dialog.close(); return;}
  const state = game();
  const rows = rules().snapshot(state);
  const hero = editingHero();
  if (edit && (edit.hero !== hero || edit.token !== preparation()?.token(state) || !rows.some(row => row.receiptKey === edit.receiptKey))) edit = null;
  const next = JSON.stringify([rows, hero, edit?.receiptKey, !!pending]);
  if (next === signature) return;
  signature = next;
  if (!rows.length) {body.replaceChildren(element('p', 'No memorials yet.')); return;}
  const views = rows.map(row => renderMemorial(row, hero));
  body.replaceChildren(...views.map(view => view.card));
  if (focusEditor) views.find(view => view.text)?.text.focus();
 }

 function open() {
  if (!available()) return;
  makeDialog();
  if (dialog.open) return;
  openedScope = scope();
  opener = document.activeElement;
  signature = '';
  setStatus('');
  dialog.showModal();
  refreshDialog();
 }

 function showButton(id, panel, before = null) {
  let link = document.getElementById(id);
  if (!link && panel && available()) {
   link = button('Hall of Remembrance', open);
   link.id = id;
   link.className = 'remembrance-button1061';
   link.setAttribute('aria-haspopup', 'dialog');
   panel.insertBefore(link, before);
  }
  if (link) link.hidden = !available();
 }

 function refresh() {
  showButton('campaign-remembrance1061', document.getElementById('campaignPanel'));
  const activities = document.getElementById('downtimeActivityStatus');
  showButton('downtime-remembrance1061', activities?.parentElement, activities);
  refreshDialog();
 }

 function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {queued = false; refresh();});
 }

 function install() {
  document.head.append(element('style', `
  .remembrance-button1061{margin-top:8px}
  .remembrance-dialog1061{box-sizing:border-box;width:min(36rem,calc(100vw - 24px));max-height:min(85vh,44rem);padding:0;border:1px solid #aa8952;border-radius:10px;background:#191e1d;color:#f5e6c9}
  .remembrance-dialog1061::backdrop{background:rgba(7,11,12,.75)}
  .remembrance-dialog1061 header{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#252923;border-bottom:1px solid #aa8952}
  .remembrance-dialog1061 h2{margin:0;font-size:1.2rem}
  .remembrance-body1061,.remembrance-status1061{padding:10px 16px;overflow-wrap:anywhere}
  .remembrance-body1061 article{padding:8px 10px;margin-bottom:8px;border:1px solid #564c35;border-radius:7px}
  .remembrance-body1061 h3,.remembrance-body1061 h4{margin:0 0 6px}
  .remembrance-body1061 dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0 0 6px}
  .remembrance-body1061 dt{color:#d4b77a}.remembrance-body1061 dd{margin:0}
  .remembrance-body1061 blockquote{margin:8px 0;white-space:pre-wrap}
  .remembrance-body1061 textarea{display:block;box-sizing:border-box;width:100%;margin:4px 0 8px;font:inherit;color:inherit;background:#252923}
  .remembrance-body1061 form button{margin-inline-end:6px}
  .remembrance-status1061:empty{display:none}
  `));
  const renderBefore = window.render;
  if (typeof renderBefore === 'function') window.render = function () {
   const result = renderBefore.apply(this, arguments);
   schedule();
   return result;
  };
  window.ascMasterworksRemembranceUI1061 = {available, open};
  refresh();
 }

 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once: true});
 else install();
})();
