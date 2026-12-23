import { h } from '../../core/dom.js';
import { confirmSheet, pageHeader, segmented, toast } from '../../core/ui.js';
import { back, missing } from '../../core/router.js';
import { CATEGORIES, STATUSES, PRIORITIES, MONTHS, labelOf } from './constants.js';
import { formatMonths } from './model.js';
import { deleteInsect, getInsect, updateInsect } from './repository.js';
import { referencesEditor } from './references.js';

const row = (label, value) => h('div', {}, h('dt', {}, label),
  h('dd', { class: value ? '' : 'is-blank' }, value || '未登録'));

const section = (title, ...children) => h('section', { class: 'panel' }, h('h2', {}, title), children);

export async function detailView({ id }) {
  const insect = await getInsect(id);
  if (!insect) return missing('この昆虫は見つかりませんでした。削除された可能性があります。');

  const save = async (patch) => {
    if (!(await updateInsect(id, patch))) throw new Error('保存先の昆虫が見つかりません');
    toast('保存しました');
  };

  const memo = memoEditor(insect.memo, (value) => updateInsect(id, { memo: value }));

  async function remove() {
    const ok = await confirmSheet('昆虫を削除', `「${insect.name}」を、参考URLとメモも含めて削除します。元には戻せません。`, '削除する', { danger: true });
    if (!ok) return;
    memo.discard();
    await deleteInsect(id);
    toast(`「${insect.name}」を削除しました`);
    back('/insects');
  }

  return {
    title: insect.name,
    tab: 'insects',
    cleanup: memo.flush,
    el: h('div', { class: 'page has-bar' },
      pageHeader(insect.name, { fallback: '/insects' }),
      h('p', { class: 'lead' }, labelOf(CATEGORIES, insect.category),
        insect.isGroup && h('span', { class: 'tag' }, '複数種を含む分類群・管理名')),

      h('section', { class: 'panel' },
        segmented({ name: 'status', label: '採集状況', options: STATUSES, value: insect.status, onchange: (status) => save({ status }) }),
        segmented({ name: 'priority', label: '採集優先度', options: PRIORITIES, value: insect.priority, onchange: (priority) => save({ priority }) })),

      section('参考URL', referencesEditor(insect.references, (references) => save({ references }))),
      section('メモ', memo.el),

      section('発生時期',
        h('p', { class: insect.months.length ? 'months-text' : 'is-blank' }, formatMonths(insect.months)),
        h('div', { class: 'month-grid', 'aria-hidden': 'true' }, MONTHS.map((month) =>
          h('span', { class: insect.months.includes(month) ? 'on' : '' }, `${month}月`)))),

      section('生息・採集', h('dl', { class: 'facts' },
        row('生息環境', insect.habitat), row('寄主植物', insect.hostPlants), row('採集方法', insect.method))),
      section('基本情報', h('dl', { class: 'facts' },
        row('和名', insect.name), row('学名', insect.scientificName), row('科', insect.family), row('属', insect.genus))),

      h('button', { class: 'btn btn-delete', type: 'button', onclick: remove }, 'この昆虫を削除'),
      h('div', { class: 'bottom-bar above-nav' },
        h('a', { class: 'btn btn-primary', href: `#/insects/${encodeURIComponent(id)}/edit` }, '基本情報・発生時期などを編集'))),
  };
}

/** 入力が止まったとき・欄を離れたとき・画面を閉じるときに自動保存するメモ欄 */
function memoEditor(initial, persist) {
  let saved = initial;
  let timer;
  const status = h('p', { class: 'hint', role: 'status' }, '入力すると自動で保存されます。');
  const area = h('textarea', {
    rows: 6, 'aria-label': 'メモ', placeholder: '採集地の情報、見つけ方、気づいたことなど', value: initial,
    oninput: () => { status.textContent = '入力中…'; clearTimeout(timer); timer = setTimeout(flush, 600); },
    onblur: () => flush(),
  });

  async function flush() {
    clearTimeout(timer);
    const value = area.value;
    if (value === saved) return;
    const before = saved;
    saved = value;
    try {
      await persist(value);
      if (area.value === value) status.textContent = '保存しました';
    } catch (error) {
      saved = before;
      status.textContent = '保存できませんでした。もう一度入力してください。';
      console.error(error);
    }
  }

  const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
  document.addEventListener('visibilitychange', onHide);
  const stop = () => document.removeEventListener('visibilitychange', onHide);

  return {
    el: h('div', {}, area, status),
    flush: () => { stop(); return flush(); },
    discard: () => { stop(); clearTimeout(timer); saved = area.value; },
  };
}
