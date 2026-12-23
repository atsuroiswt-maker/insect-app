// 機能をまたいで使う画面部品
import { h, icon, replace } from './dom.js';
import { back } from './router.js';

let toastTimer;

export function toast(message, action) {
  const el = document.getElementById('toast');
  clearTimeout(toastTimer);
  replace(el, h('span', {}, message), action
    && h('button', { type: 'button', onclick: action.run }, action.label));
  el.classList.add('is-visible');
  if (!action) toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

export function pageHeader(title, { fallback } = {}) {
  return h('header', { class: 'page-header' },
    fallback && h('button', {
      class: 'icon-btn', type: 'button', 'aria-label': '戻る', onclick: () => back(fallback),
    }, icon('back')),
    h('h1', {}, title));
}

/** 画面下から出るダイアログ。閉じたときに close(value) の値を返す */
export function sheet(title, build) {
  return new Promise((resolve) => {
    let result = null;
    const dialog = h('dialog', { class: 'sheet', 'aria-label': title });
    const close = (value) => { result = value; dialog.close(); };
    dialog.append(h('h2', {}, title), build(close));
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { dialog.remove(); resolve(result); });
    document.body.append(dialog);
    dialog.showModal();
  });
}

export async function confirmSheet(title, message, okLabel, { danger = false } = {}) {
  return Boolean(await sheet(title, (close) => h('div', {},
    h('p', {}, message),
    h('div', { class: 'actions' },
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => close(false) }, 'キャンセル'),
      h('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, type: 'button', onclick: () => close(true) }, okLabel)))));
}

/** 1つだけ選ぶボタン群 */
export function segmented({ name, label, options, value, onchange }) {
  return h('fieldset', { class: 'segmented' },
    h('legend', {}, label),
    h('div', { class: 'segmented-row' }, options.map((option) => h('label', {},
      h('input', {
        type: 'radio', name, value: option.id ?? '', checked: option.id === value,
        onchange: () => onchange?.(option.id),
      }),
      h('span', {}, option.label)))));
}
