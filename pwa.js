// Service Worker の登録、更新の案内、ホーム画面への追加
import { h } from './core/dom.js';
import { toast } from './core/ui.js';

let installPrompt = null;
let redraw = null;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  redraw?.();
});
window.addEventListener('appinstalled', () => { installPrompt = null; redraw?.(); });

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/** 「ホーム画面に追加」の案内を描く。状態が変わると描き直す */
export function installSection(render) {
  redraw = () => render(isInstalled() ? null : h('section', { class: 'panel' },
    h('h2', {}, 'ホーム画面に追加'),
    installPrompt
      ? h('button', { class: 'btn', type: 'button', onclick: async () => {
        const prompt = installPrompt;
        installPrompt = null;
        await prompt.prompt();
        redraw?.();
      } }, 'ホーム画面に追加する')
      : h('ul', { class: 'steps' },
        h('li', {}, h('b', {}, 'iPhone：'), 'Safariの共有ボタンから「ホーム画面に追加」'),
        h('li', {}, h('b', {}, 'Android：'), 'Chromeのメニューから「ホーム画面に追加」'))));
  redraw();
  return () => { redraw = null; };
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  let updating = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });

  const offer = (worker) => toast('新しい版があります', {
    label: '更新する',
    run: () => { updating = true; worker.postMessage('skip-waiting'); },
  });

  try {
    const registration = await navigator.serviceWorker.register('sw.js');
    if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
      });
    });
  } catch (error) {
    console.error('オフライン機能を準備できませんでした', error);
  }
}
