// 起動処理。機能を追加するときは routes と TABS に足す。
import { h, icon, replace } from './core/dom.js';
import { startRouter } from './core/router.js';
import { toast } from './core/ui.js';
import { registerServiceWorker } from './pwa.js';
import { homeView } from './features/home/view.js';
import { calendarView } from './features/calendar/view.js';
import { dataView } from './features/data/view.js';
import { insectRoutes } from './features/insects/index.js';

const TABS = [
  { id: 'home', label: 'ホーム', path: '/', icon: 'home' },
  { id: 'insects', label: 'ほしい虫リスト', path: '/insects', icon: 'list' },
  { id: 'data', label: 'データ管理', path: '/data', icon: 'data' },
];

const routes = [
  { path: '/', view: homeView },
  { path: '/calendar/:month', view: calendarView },
  { path: '/data', view: dataView },
  ...insectRoutes,
];

const nav = document.getElementById('nav');

window.addEventListener('unhandledrejection', (event) => {
  console.error(event.reason);
  toast('保存できませんでした。もう一度お試しください。');
});

startRouter({
  routes,
  outlet: document.getElementById('view'),
  onChange: (view) => {
    nav.hidden = Boolean(view.hideNav);
    replace(nav, TABS.map((tab) => h('a', {
      href: `#${tab.path}`, 'aria-current': tab.id === view.tab ? 'page' : null,
    }, icon(tab.icon), h('span', {}, tab.label))));
  },
});
registerServiceWorker();
