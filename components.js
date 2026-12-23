import { h } from '../../core/dom.js';
import { CATEGORIES, STATUSES, PRIORITIES, MONTHS, labelOf } from './constants.js';
import { formatMonths } from './model.js';

/** 図鑑の発生期の帯。塗られたマスが発生月、下の印が今月 */
export function monthBar(months) {
  const now = new Date().getMonth() + 1;
  return h('div', { class: 'month-bar', 'aria-hidden': 'true' }, MONTHS.map((month) => h('i', {
    class: [months.includes(month) && 'on', month === now && 'now'].filter(Boolean).join(' '),
  })));
}

export function insectCard(insect) {
  return h('a', { class: 'card', href: `#/insects/${encodeURIComponent(insect.id)}` },
    h('div', { class: 'card-head' },
      h('h3', {}, insect.name),
      h('span', { class: `status status-${insect.status}` }, labelOf(STATUSES, insect.status))),
    h('p', { class: 'card-sub' }, labelOf(CATEGORIES, insect.category),
      insect.isGroup && h('span', { class: 'tag' }, '分類群')),
    monthBar(insect.months),
    h('dl', { class: 'card-facts' },
      h('div', {}, h('dt', {}, '発生時期'),
        h('dd', { class: insect.months.length ? '' : 'is-blank' }, formatMonths(insect.months))),
      h('div', {}, h('dt', {}, '優先度'),
        h('dd', { class: insect.priority ? `priority-${insect.priority}` : 'is-blank' }, labelOf(PRIORITIES, insect.priority)))));
}

export const cardList = (insects) => h('div', { class: 'cards' }, insects.map(insectCard));
