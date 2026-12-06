(() => {
  'use strict';

  const requests = [];
  let active = null;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function settle(request, value) {
    request.signal?.removeEventListener('abort', request.abort);
    request.resolve(value);
  }

  function abort(request) {
    if (active?.request === request) {
      active.finish(null);
      return;
    }
    const index = requests.indexOf(request);
    if (index < 0) return;
    requests.splice(index, 1);
    settle(request, null);
  }

  function showNext() {
    if (active || !requests.length) return;

    const request = requests.shift();
    const { title, message, options, cancelLabel, opener } = request;
    const dialog = element('dialog', 'asc-game-choice');
    const header = element('header', 'asc-game-choice-header');
    const heading = element('h2', 'asc-game-choice-title', title);
    const body = element('div', 'asc-game-choice-body');
    const actions = element('div', 'asc-game-choice-options');
    const footer = element('footer', 'asc-game-choice-footer');
    const cancel = cancelLabel === null ? null : element('button', 'asc-game-choice-cancel', cancelLabel);
    const page = document.documentElement;
    const { scrollX, scrollY } = window;

    heading.id = 'asc-game-choice-title';
    heading.tabIndex = -1;
    dialog.setAttribute('aria-labelledby', heading.id);
    if (message) {
      const description = element('p', 'asc-game-choice-message', message);
      description.id = 'asc-game-choice-message';
      dialog.setAttribute('aria-describedby', description.id);
      body.append(description);
    }

    const current = { request, dialog, opener, finish };
    active = current;

    function finish(value) {
      if (active !== current) return;
      active = null;
      if (dialog.open) dialog.close();
      dialog.remove();
      page.classList.remove('asc-game-choice-open');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      if (window.scrollX !== scrollX || window.scrollY !== scrollY) window.scrollTo(scrollX, scrollY);

      settle(request, value);
      queueMicrotask(showNext);
    }

    for (const [index, { id, label, description, disabled }] of options.entries()) {
      const button = element('button', 'asc-game-choice-option');
      button.type = 'button';
      button.disabled = Boolean(disabled);
      const labelElement = element('span', 'asc-game-choice-label', label);
      labelElement.id = `asc-game-choice-option-${index}`;
      button.setAttribute('aria-labelledby', labelElement.id);
      button.append(labelElement);
      if (description) {
        const detail = element('span', 'asc-game-choice-description', description);
        detail.id = `${labelElement.id}-description`;
        button.setAttribute('aria-describedby', detail.id);
        button.append(detail);
      }
      button.addEventListener('click', () => {
        if (!button.disabled) finish(id);
      });
      actions.append(button);
    }

    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (cancel) finish(null);
    });
    dialog.addEventListener('close', () => finish(null));

    header.append(heading);
    body.append(actions);
    dialog.append(header, body);
    if (cancel) {
      cancel.type = 'button';
      cancel.addEventListener('click', () => finish(null));
      footer.append(cancel);
      dialog.append(footer);
    }
    document.body.append(dialog);
    page.classList.add('asc-game-choice-open');
    try {
      dialog.showModal();
    } catch {
      finish(null);
      return;
    }
    if (active === current) heading.focus({ preventScroll: true });
  }

  function choose({ title = 'Choose an option', message = '', options = [], cancelLabel = 'Cancel', signal } = {}) {
    const choices = options.filter(option => option?.id != null).map(option => ({ ...option }));
    if (signal?.aborted || !choices.some(option => !option.disabled)) return Promise.resolve(null);
    const focused = document.activeElement;
    const opener = active?.dialog.contains(focused) ? active.opener : focused;

    return new Promise(resolve => {
      const request = { title, message, options: choices, cancelLabel, resolve, opener, signal };
      request.abort = () => abort(request);
      requests.push(request);
      signal?.addEventListener('abort', request.abort, { once: true });
      showNext();
    });
  }

  async function confirm({ title, message, acceptLabel = 'Confirm', declineLabel = 'Cancel', signal } = {}) {
    const choice = await choose({
      title,
      message,
      options: [{ id: true, label: acceptLabel }],
      cancelLabel: declineLabel,
      signal,
    });
    return choice === true;
  }

  window.ascGameChoice = Object.freeze({ choose, confirm });
})();
