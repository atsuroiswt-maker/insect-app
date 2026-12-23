// 参考情報（URL・サイト名・メモ）の一覧と編集。詳細画面と編集画面の両方で使う。
import { h, icon, replace } from '../../core/dom.js';
import { confirmSheet, sheet } from '../../core/ui.js';
import { newId, normalizeUrl } from './model.js';

function hostOf(url) {
  try { return new URL(url).hostname; } catch { return url; }
}

/** onchange には変更後の配列が渡る */
export function referencesEditor(initial, onchange) {
  let items = [...initial];
  const list = h('div', { class: 'refs' });

  async function commit(next) {
    await onchange(next);
    items = next;
    draw();
  }

  async function edit(ref) {
    const saved = await editSheet(ref);
    if (!saved) return;
    await commit(ref
      ? items.map((item) => (item.id === ref.id ? { ...item, ...saved } : item))
      : [...items, { id: newId(), ...saved }]);
  }

  async function remove(ref) {
    const name = ref.siteName || hostOf(ref.url);
    if (await confirmSheet('参考情報を削除', `「${name}」を削除します。`, '削除する', { danger: true })) {
      await commit(items.filter((item) => item.id !== ref.id));
    }
  }

  function draw() {
    replace(list, items.length === 0 && h('p', { class: 'is-blank' }, 'まだ登録されていません。'),
      items.map((ref) => {
        const href = normalizeUrl(ref.url);
        const label = [
          h('span', { class: 'ref-text' },
            h('strong', {}, ref.siteName || hostOf(ref.url)),
            h('span', { class: 'ref-url' }, ref.url)),
        ];
        return h('article', { class: 'ref' },
          href
            ? h('a', { class: 'ref-link', href, target: '_blank', rel: 'noopener noreferrer' }, label, icon('open'))
            : h('div', { class: 'ref-link' }, label),
          ref.note && h('p', { class: 'ref-note' }, ref.note),
          h('div', { class: 'ref-actions' },
            h('button', { class: 'text-btn', type: 'button', onclick: () => edit(ref) }, '編集'),
            h('button', { class: 'text-btn is-danger', type: 'button', onclick: () => remove(ref) }, '削除')));
      }));
  }

  draw();
  return h('div', {}, list,
    h('button', { class: 'btn btn-add', type: 'button', onclick: () => edit(null) }, icon('plus'), '参考URLを追加'));
}

function editSheet(ref) {
  return sheet(ref ? '参考情報を編集' : '参考URLを追加', (close) => {
    const url = h('input', { type: 'text', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://', value: ref?.url ?? '', 'aria-describedby': 'ref-error' });
    const siteName = h('input', { type: 'text', placeholder: '例：個人採集ブログ', value: ref?.siteName ?? '' });
    const note = h('textarea', { rows: 4, placeholder: '例：茨城県での採集記録。発生時期の参考になる。', value: ref?.note ?? '' });
    const error = h('p', { class: 'error', id: 'ref-error', role: 'alert' });

    return h('form', {
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        event.stopPropagation();
        const normalized = normalizeUrl(url.value);
        if (!normalized) {
          error.textContent = url.value.trim()
            ? 'URLの形式を確認してください（例：https://example.com）。'
            : 'URLを入力してください。';
          url.setAttribute('aria-invalid', 'true');
          url.focus();
          return;
        }
        close({ url: normalized, siteName: siteName.value.trim(), note: note.value.trim() });
      },
    },
    h('label', { class: 'field' }, h('span', {}, 'URL'), url), error,
    h('label', { class: 'field' }, h('span', {}, 'サイト名'), siteName),
    h('label', { class: 'field' }, h('span', {}, '参考になる情報のメモ'), note),
    h('div', { class: 'actions' },
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => close(null) }, 'キャンセル'),
      h('button', { class: 'btn btn-primary', type: 'submit' }, ref ? '保存する' : '追加する')));
  });
}
