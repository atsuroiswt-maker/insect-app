// URLの # 以降で画面を切り替える。画面は { el, title, tab, hideNav, guard, cleanup } を返す。
import { h } from './dom.js';

const scrolls = new Map();
let routes = [];
let outlet;
let onChange = () => {};
let current = null;
let position = 0;
let token = 0;
let ignoreNext = false;

export function startRouter(options) {
  ({ routes, outlet, onChange } = options);
  history.scrollRestoration = 'manual';
  position = history.state?.position ?? 0;
  history.replaceState({ position }, '');
  window.addEventListener('hashchange', handleChange);
  return render(false);
}

export function go(path) { location.hash = path; }

/** 履歴を増やさずに移動する */
export async function replaceWith(path) {
  scrolls.set(position, 0);
  history.replaceState({ position }, '', `#${path}`);
  await render(false);
}

/** 前の画面へ戻る。履歴がなければ fallback へ移動する */
export function back(fallback) {
  if (position > 0) history.back();
  else replaceWith(fallback);
}

async function handleChange() {
  if (ignoreNext) { ignoreNext = false; return; }
  const target = history.state?.position;
  const isNew = target === undefined;

  if (current?.guard && !(await current.guard())) {
    ignoreNext = true;
    history.go(isNew ? -1 : position - target);
    return;
  }
  scrolls.set(position, window.scrollY);
  position = isNew ? position + 1 : target;
  if (isNew) history.replaceState({ position }, '');
  await render(!isNew);
}

function match(path) {
  for (const route of routes) {
    const names = [];
    const pattern = route.path.replace(/:(\w+)/g, (_, name) => { names.push(name); return '([^/]+)'; });
    const found = path.match(new RegExp(`^${pattern}$`));
    if (found) {
      const params = Object.fromEntries(names.map((name, i) => [name, decodeURIComponent(found[i + 1])]));
      return { route, params };
    }
  }
  return null;
}

async function render(restoreScroll) {
  const mine = ++token;
  document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
  const previous = current;
  current = null;
  await previous?.cleanup?.();

  let view;
  try {
    const found = match(location.hash.slice(1) || '/');
    view = found ? await found.route.view(found.params) : missing();
  } catch (error) {
    console.error(error);
    view = failed();
  }
  if (mine !== token) { await view.cleanup?.(); return; }

  current = view;
  outlet.replaceChildren(view.el);
  document.title = view.title ? `${view.title}｜昆虫採集管理` : '昆虫採集管理';
  onChange(view);
  window.scrollTo(0, restoreScroll ? scrolls.get(position) ?? 0 : 0);
}

export function missing(message = 'この画面は見つかりませんでした。') {
  return {
    title: '見つかりません',
    el: h('div', { class: 'page' }, h('div', { class: 'empty' },
      h('p', {}, message),
      h('a', { class: 'btn', href: '#/insects' }, 'ほしい虫リストへ'))),
  };
}

function failed() {
  return {
    title: '読み込みエラー',
    el: h('div', { class: 'page' }, h('div', { class: 'empty' },
      h('p', {}, 'データを読み込めませんでした。プライベートブラウズを使っている場合は、通常のウィンドウで開いてください。'),
      h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, 'もう一度読み込む'))),
  };
}
