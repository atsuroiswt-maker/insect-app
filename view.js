import { h } from '../../core/dom.js';
import { go } from '../../core/router.js';
import { MONTHS, STATUSES, cardList, insectsInMonth, listInsects, presetFilters } from '../insects/index.js';

export async function homeView() {
  const insects = await listInsects();
  const month = new Date().getMonth() + 1;
  const candidates = insectsInMonth(insects, month);
  const unregistered = insects.filter((insect) => insect.months.length === 0).length;

  const openList = (filters) => { presetFilters(filters); go('/insects'); };

  return {
    tab: 'home',
    el: h('div', { class: 'page' },
      h('header', { class: 'hero' },
        h('h1', {}, '今月の採集候補'),
        h('p', {}, h('b', {}, `${month}月`), h('span', {}, `${candidates.length}件`))),
      candidates.length ? cardList(candidates) : h('div', { class: 'empty' },
        h('p', {}, `発生時期に${month}月を含む昆虫は登録されていません。`)),
      unregistered > 0 && h('button', { class: 'notice', type: 'button', onclick: () => openList({ month: ['other'] }) },
        h('span', {}, `発生時期が未登録の昆虫が${unregistered}件あります。登録すると採集候補に表示されます。`),
        h('b', {}, '一覧を見る')),

      h('section', {}, h('h2', { class: 'section-title' }, '月別採集カレンダー'),
        h('div', { class: 'calendar' }, MONTHS.map((m) => {
          const count = insectsInMonth(insects, m).length;
          return h('a', { href: `#/calendar/${m}`, class: [count && 'has', m === month && 'now'].filter(Boolean).join(' ') },
            h('b', {}, `${m}月`), h('span', {}, `${count}件`));
        }))),

      h('section', {}, h('h2', { class: 'section-title' }, '採集の進み具合'),
        h('div', { class: 'progress' }, STATUSES.map((status) => h('button', {
          type: 'button', class: `progress-${status.id}`, onclick: () => openList({ status: [status.id] }),
        }, h('b', {}, String(insects.filter((insect) => insect.status === status.id).length)), h('span', {}, status.label)))))),
  };
}
