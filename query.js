// 一覧の検索・絞り込み・並び替え（画面に依存しない処理）
import { CATEGORIES, STATUSES, PRIORITIES, matchesMonthFilter } from './constants.js';

const rank = (options, id) => options.findIndex((option) => option.id === id);
const byName = (a, b) => a.name.localeCompare(b.name, 'ja');
const byCreated = (a, b) => a.createdAt.localeCompare(b.createdAt);
const firstMonth = (insect) => insect.months[0] ?? 99;

export const SORTS = [
  { id: 'created', label: '登録順', compare: byCreated },
  { id: 'name', label: '和名順', compare: byName },
  { id: 'month', label: '発生時期が早い順', compare: (a, b) => firstMonth(a) - firstMonth(b) || byCreated(a, b) },
  { id: 'priority', label: '優先度が高い順', compare: (a, b) => rank(PRIORITIES, a.priority) - rank(PRIORITIES, b.priority) || byCreated(a, b) },
  { id: 'status', label: '採集状況順', compare: (a, b) => rank(STATUSES, a.status) - rank(STATUSES, b.status) || byCreated(a, b) },
  { id: 'category', label: '分類順', compare: (a, b) => rank(CATEGORIES, a.category) - rank(CATEGORIES, b.category) || byCreated(a, b) },
  { id: 'updated', label: '更新が新しい順', compare: (a, b) => b.updatedAt.localeCompare(a.updatedAt) },
];

/** 全角半角・大文字小文字・ひらがなカタカナの違いを無視する */
export function fold(value) {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[\u3041-\u3096]/g, (char) => String.fromCharCode(char.charCodeAt(0) + 0x60));
}

function searchText(insect) {
  return fold([
    insect.name, insect.scientificName, insect.family, insect.genus,
    insect.hostPlants, insect.habitat, insect.method, insect.memo,
    ...insect.references.flatMap((ref) => [ref.siteName, ref.url, ref.note]),
  ].join('\n'));
}

export const emptyFilters = () => ({ category: [], month: [], status: [], priority: [] });

/** 同じ項目の中は「いずれか」、項目どうしは「すべて」に当てはまるものを返す */
export function queryInsects(insects, { text = '', filters = emptyFilters(), sort = 'created' } = {}) {
  const words = fold(text).split(/\s+/).filter(Boolean);
  const allows = (selected, value) => selected.length === 0 || selected.includes(value);
  return insects
    .filter((insect) => {
      if (!allows(filters.category, insect.category)) return false;
      if (!allows(filters.status, insect.status)) return false;
      if (!allows(filters.priority, insect.priority)) return false;
      if (filters.month.length && !filters.month.some((id) => matchesMonthFilter(insect, id))) return false;
      if (!words.length) return true;
      const target = searchText(insect);
      return words.every((word) => target.includes(word));
    })
    .sort(SORTS.find((option) => option.id === sort).compare);
}

/** その月に発生する昆虫。発生時期が未登録のものは含まれない */
export function insectsInMonth(insects, month) {
  return insects.filter((insect) => insect.months.includes(month))
    .sort(SORTS.find((option) => option.id === 'priority').compare);
}
