import { h } from '../../core/dom.js';
import { confirmSheet, pageHeader, segmented, toast } from '../../core/ui.js';
import { back, missing, replaceWith } from '../../core/router.js';
import { CATEGORIES, STATUSES, PRIORITIES, MONTHS } from './constants.js';
import { normalizeInsect } from './model.js';
import { createInsect, getInsect, updateInsect } from './repository.js';
import { referencesEditor } from './references.js';

export async function formView({ id }) {
  const existing = id ? await getInsect(id) : null;
  if (id && !existing) return missing('この昆虫は見つかりませんでした。削除された可能性があります。');

  const draft = existing ?? normalizeInsect({});
  let { references, status, priority } = draft;
  let dirty = false;
  let saving = false;
  const touch = () => { dirty = true; };

  const input = (key, attrs = {}) => h('input', { type: 'text', autocomplete: 'off', value: draft[key], ...attrs });
  const area = (key, attrs = {}) => h('textarea', { rows: 3, value: draft[key], ...attrs });
  const field = (label, control) => h('label', { class: 'field' }, h('span', {}, label), control);

  const error = h('p', { class: 'error', role: 'alert', id: 'name-error' });
  const controls = {
    name: input('name', {
      'aria-required': 'true', 'aria-describedby': 'name-error',
      oninput: (event) => { error.textContent = ''; event.target.removeAttribute('aria-invalid'); },
    }),
    scientificName: input('scientificName', { autocapitalize: 'off', spellcheck: 'false' }),
    family: input('family'),
    genus: input('genus'),
    habitat: area('habitat'),
    hostPlants: area('hostPlants'),
    method: area('method'),
    memo: area('memo', { rows: 6, 'aria-label': 'メモ' }),
  };
  const category = h('select', {}, CATEGORIES.map((option) => h('option', { value: option.id }, option.label)));
  category.value = draft.category;
  const isGroup = h('input', { type: 'checkbox', checked: draft.isGroup });
  const months = MONTHS.map((month) => h('input', { type: 'checkbox', value: String(month), checked: draft.months.includes(month) }));

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!controls.name.value.trim()) {
      error.textContent = '和名を入力してください。';
      controls.name.setAttribute('aria-invalid', 'true');
      controls.name.focus();
      controls.name.scrollIntoView({ block: 'center' });
      return;
    }
    const fields = {
      ...Object.fromEntries(Object.entries(controls).map(([key, control]) => [key, control.value])),
      category: category.value,
      isGroup: isGroup.checked,
      months: months.filter((box) => box.checked).map((box) => Number(box.value)),
      status, priority, references,
    };
    saving = true;
    try {
      if (existing) {
        if (!(await updateInsect(id, fields))) throw new Error('保存先の昆虫が見つかりません');
        dirty = false;
        back(`/insects/${encodeURIComponent(id)}`);
      } else {
        const created = await createInsect(fields);
        dirty = false;
        await replaceWith(`/insects/${encodeURIComponent(created.id)}`);
      }
      toast(existing ? '変更を保存しました' : `「${fields.name.trim()}」を登録しました`);
    } finally {
      saving = false;
    }
  }

  const fallback = existing ? `/insects/${encodeURIComponent(id)}` : '/insects';
  return {
    title: existing ? `${existing.name}を編集` : '昆虫を登録',
    tab: 'insects',
    hideNav: true,
    guard: () => !dirty || confirmSheet('入力内容を破棄しますか？', '保存していない変更があります。', '破棄する', { danger: true }),
    el: h('form', { class: 'page has-bar', novalidate: true, onsubmit: submit, oninput: touch, onchange: touch },
      pageHeader(existing ? '昆虫を編集' : '昆虫を登録', { fallback }),
      h('section', { class: 'panel' }, h('h2', {}, '基本情報'),
        field('和名（必須）', controls.name), error,
        h('label', { class: 'check' }, isGroup, h('span', {}, '複数種を含む分類群・管理名')),
        field('分類', category),
        field('学名', controls.scientificName),
        h('div', { class: 'two' }, field('科', controls.family), field('属', controls.genus))),
      h('section', { class: 'panel' },
        h('fieldset', { class: 'month-picker' }, h('legend', {}, '発生時期'),
          h('div', {}, months.map((box, i) => h('label', { class: 'chip-check' }, box, h('span', {}, `${MONTHS[i]}月`)))))),
      h('section', { class: 'panel' },
        segmented({ name: 'status', label: '採集状況', options: STATUSES, value: status, onchange: (value) => { status = value; } }),
        segmented({ name: 'priority', label: '採集優先度', options: PRIORITIES, value: priority, onchange: (value) => { priority = value; } })),
      h('section', { class: 'panel' }, h('h2', {}, '生息・採集'),
        field('生息環境', controls.habitat), field('寄主植物', controls.hostPlants), field('採集方法', controls.method)),
      h('section', { class: 'panel' }, h('h2', {}, '参考URL'),
        referencesEditor(references, (next) => { references = next; touch(); })),
      h('section', { class: 'panel' }, h('h2', {}, 'メモ'), h('label', { class: 'field' }, controls.memo)),
      h('div', { class: 'bottom-bar' }, h('div', { class: 'actions' },
        h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => back(fallback) }, 'キャンセル'),
        h('button', { class: 'btn btn-primary', type: 'submit' }, existing ? '変更を保存' : '登録する')))),
  };
}
