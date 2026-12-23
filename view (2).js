import { h } from '../../core/dom.js';
import { missing, replaceWith } from '../../core/router.js';
import { pageHeader } from '../../core/ui.js';
import { MONTHS, cardList, insectsInMonth, listInsects } from '../insects/index.js';

export async function calendarView({ month: raw }) {
  const month = Number(raw);
  if (!MONTHS.includes(month)) return missing();
  const insects = await listInsects();
  const found = insectsInMonth(insects, month);

  return {
    title: `${month}月の採集候補`,
    tab: 'home',
    el: h('div', { class: 'page' },
      pageHeader('月別採集カレンダー', { fallback: '/' }),
      h('div', { class: 'calendar calendar-small', role: 'group', 'aria-label': '月を選ぶ' }, MONTHS.map((m) => h('button', {
        type: 'button', 'aria-pressed': String(m === month),
        class: insectsInMonth(insects, m).length ? 'has' : '',
        onclick: () => replaceWith(`/calendar/${m}`),
      }, `${m}月`))),
      h('h2', { class: 'section-title', role: 'status' }, `${month}月の採集候補　${found.length}件`),
      found.length ? cardList(found) : h('div', { class: 'empty' },
        h('p', {}, `発生時期に${month}月を含む昆虫は登録されていません。`))),
  };
}
