import { h, replace } from '../../core/dom.js';
import { confirmSheet, pageHeader, sheet, toast } from '../../core/ui.js';
import { getMeta, setMeta } from '../../core/db.js';
import { listInsects } from '../insects/index.js';
import { installSection } from '../../pwa.js';
import { buildBackup, parseBackup, restoreBackup } from './backup.js';

const formatDate = (iso) => new Date(iso).toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' });

export async function dataView() {
  const [insects, lastExport] = await Promise.all([listInsects(), getMeta('lastExportAt')]);
  const total = h('dd', {}, `${insects.length}件`);
  const last = h('dd', {}, lastExport ? formatDate(lastExport) : 'まだありません');
  const error = h('p', { class: 'error', role: 'alert' });
  const picker = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: importFile });

  async function recordExport() {
    const now = new Date().toISOString();
    await setMeta('lastExportAt', now);
    last.textContent = formatDate(now);
  }

  async function download() {
    const file = await buildBackup();
    const url = URL.createObjectURL(file);
    const link = h('a', { href: url, download: file.name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    await recordExport();
    toast('JSONを書き出しました');
  }

  async function share() {
    try {
      await navigator.share({ files: [await buildBackup()] });
      await recordExport();
    } catch (reason) {
      if (reason.name !== 'AbortError') toast('共有できませんでした。「JSONを書き出す」を使ってください。');
    }
  }

  async function importFile() {
    const [file] = picker.files;
    if (!file) return;
    error.textContent = '';
    try {
      const sections = parseBackup(await file.text());
      const count = sections.reduce((sum, { items }) => sum + items.length, 0);
      const skipped = sections.reduce((sum, item) => sum + item.skipped, 0);
      const mode = await sheet('データの読み込み', (close) => h('div', {},
        h('p', {}, `${count}件の昆虫が見つかりました。`, skipped > 0 && `和名のない${skipped}件は読み込みません。`),
        h('button', { class: 'choice', type: 'button', onclick: () => close('merge') },
          h('b', {}, '今のデータに追加する'), h('span', {}, '同じ昆虫がある場合は、ファイルの内容で上書きします。')),
        h('button', { class: 'choice', type: 'button', onclick: () => close('replace') },
          h('b', {}, 'すべて入れ替える'), h('span', {}, '今のデータを消して、ファイルの内容だけにします。')),
        h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => close(null) }, 'キャンセル')));
      if (!mode) return;
      if (mode === 'replace' && !(await confirmSheet('すべて入れ替えますか？', `今登録されているデータをすべて消し、ファイルの${count}件に入れ替えます。元には戻せません。`, '入れ替える', { danger: true }))) return;
      await restoreBackup(sections, { replace: mode === 'replace' });
      total.textContent = `${(await listInsects()).length}件`;
      toast(`${count}件を読み込みました`);
    } catch (reason) {
      console.error(reason);
      error.textContent = reason.message || '読み込めませんでした。';
    } finally {
      picker.value = '';
    }
  }

  const canShare = (() => {
    try {
      return Boolean(navigator.canShare?.({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }));
    } catch { return false; }
  })();

  const install = h('div');
  const stopInstall = installSection((content) => replace(install, content));

  return {
    title: 'データ管理',
    tab: 'data',
    cleanup: stopInstall,
    el: h('div', { class: 'page' },
      pageHeader('データ管理'),
      h('section', { class: 'panel' }, h('dl', { class: 'facts' },
        h('div', {}, h('dt', {}, '登録数'), total),
        h('div', {}, h('dt', {}, '最後の書き出し'), last))),
      h('section', { class: 'panel' }, h('h2', {}, '書き出し（エクスポート）'),
        h('p', {}, 'データはこの端末のブラウザ内だけに保存されています。機種変更や故障に備えて、ときどき書き出してください。'),
        h('div', { class: 'stack' },
          h('button', { class: 'btn btn-primary', type: 'button', onclick: download }, 'JSONを書き出す'),
          canShare && h('button', { class: 'btn', type: 'button', onclick: share }, '共有メニューから保存'))),
      h('section', { class: 'panel' }, h('h2', {}, '読み込み（インポート）'),
        h('p', {}, '書き出したJSONを選びます。追加するか入れ替えるかは、次の画面で選べます。'),
        h('button', { class: 'btn', type: 'button', onclick: () => picker.click() }, 'JSONを選ぶ'), picker, error),
      install),
  };
}
