import { h, icon, replace } from '../../core/dom.js';
import { pageHeader, sheet } from '../../core/ui.js';
import { CATEGORIES, STATUSES, PRIORITIES, MONTH_FILTERS, labelOf } from './constants.js';
import { SORTS, emptyFilters, queryInsects } from './query.js';
import { listInsects } from './repository.js';
import { cardList } from './components.js';

const FACETS = [
  { key: 'category', label: '分類', options: CATEGORIES },
  { key: 'month', label: '発生時期', options: MONTH_FILTERS },
  { key: 'status', label: '採集状況', options: STATUSES },
  { key: 'priority', label: '優先度', options: PRIORITIES },
];

// 詳細画面から戻ったときに条件を保つため、画面の外で持つ
const state = { text: '', filters: emptyFilters(), sort: 'created' };

/** ほかの画面から条件を指定して一覧を開くときに使う */
export function presetFilters(filters) {
  state.text = '';
  state.filters = { ...emptyFilters(), ...filters };
}

export async function listView() {
  const insects = await listInsects();
  const results = h('div');
  const count = h('p', { class: 'count', role: 'status' });
  const active = h('div', { class: 'active-filters' });
  const filterButton = h('button', { class: 'btn btn-quiet', type: 'button', onclick: openFilters });

  const search = h('input', {
    type: 'search', placeholder: '和名・メモなどで検索', 'aria-label': '昆虫を検索', value: state.text,
    oninput: (event) => { state.text = event.target.value; draw(); },
  });
  const sort = h('select', { 'aria-label': '並び替え', onchange: (event) => { state.sort = event.target.value; draw(); } },
    SORTS.map((option) => h('option', { value: option.id }, option.label)));
  sort.value = state.sort;

  const toggle = (key, id) => {
    const selected = state.filters[key];
    state.filters[key] = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    draw();
  };
  const reset = () => { state.filters = emptyFilters(); state.text = ''; search.value = ''; draw(); };

  function draw() {
    const found = queryInsects(insects, state);
    const chosen = FACETS.flatMap((facet) => state.filters[facet.key].map((id) => ({ facet, id })));
    count.textContent = found.length === insects.length ? `${insects.length}件` : `${insects.length}件中 ${found.length}件`;
    replace(filterButton, icon('filter'), chosen.length ? `絞り込み（${chosen.length}）` : '絞り込み');
    replace(active, chosen.map(({ facet, id }) => {
      const name = facet.key === 'priority' ? `優先度：${labelOf(facet.options, id)}` : labelOf(facet.options, id);
      return h('button', { class: 'chip is-on', type: 'button', 'aria-label': `${name}の絞り込みを外す`, onclick: () => toggle(facet.key, id) }, `${name} ×`);
    }));
    if (found.length) replace(results, cardList(found));
    else if (insects.length) {
      replace(results, h('div', { class: 'empty' }, h('p', {}, '条件に合う昆虫がいません。'),
        h('button', { class: 'btn', type: 'button', onclick: reset }, '条件をすべて外す')));
    } else {
      replace(results, h('div', { class: 'empty' }, h('p', {}, 'まだ昆虫が登録されていません。'),
        h('a', { class: 'btn', href: '#/insects/new' }, '昆虫を登録する')));
    }
  }

  function openFilters() {
    sheet('絞り込み', (close) => {
      const show = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => close() });
      const refresh = () => { show.textContent = `${queryInsects(insects, state).length}件を表示`; };
      const groups = h('div', { class: 'sheet-scroll' });
      const drawGroups = () => replace(groups, FACETS.map((facet) => h('fieldset', { class: 'chips' },
        h('legend', {}, facet.label),
        facet.options.map((option) => h('label', { class: 'chip-check' },
          h('input', {
            type: 'checkbox', checked: state.filters[facet.key].includes(option.id),
            onchange: () => { toggle(facet.key, option.id); refresh(); },
          }),
          h('span', {}, option.label))))));
      drawGroups();
      refresh();
      return h('div', {}, groups, h('div', { class: 'actions' },
        h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { state.filters = emptyFilters(); draw(); drawGroups(); refresh(); } }, 'すべて外す'),
        show));
    });
  }

  draw();
  return {
    title: 'ほしい虫リスト',
    tab: 'insects',
    el: h('div', { class: 'page has-fab' },
      pageHeader('ほしい虫リスト'),
      h('div', { class: 'toolbar' }, search, h('div', { class: 'toolbar-row' }, filterButton, sort)),
      active, count, results,
      h('a', { class: 'fab', href: '#/insects/new' }, icon('plus'), '登録')),
  };
}
