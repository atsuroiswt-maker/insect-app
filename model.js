import { CATEGORIES, STATUSES, PRIORITIES } from './constants.js';

export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const oneOf = (options, value, fallback) => (options.some((o) => o.id === value) ? value : fallback);

/**
 * 昆虫データの形をそろえる。新規登録・編集・インポートはすべてここを通る。
 * 知らない項目は消さずに残す（新しい版で書き出したデータを壊さないため）。
 */
export function normalizeInsect(raw) {
  const now = new Date().toISOString();
  return {
    ...raw,
    id: text(raw.id) || newId(),
    name: text(raw.name),
    isGroup: raw.isGroup === true, // 複数種を含む分類群・管理名
    category: oneOf(CATEGORIES, raw.category, 'other'),
    scientificName: text(raw.scientificName),
    family: text(raw.family),
    genus: text(raw.genus),
    months: [...new Set(Array.isArray(raw.months) ? raw.months : [])]
      .filter((month) => Number.isInteger(month) && month >= 1 && month <= 12)
      .sort((a, b) => a - b),
    priority: oneOf(PRIORITIES, raw.priority, null),
    status: oneOf(STATUSES, raw.status, 'uncollected'),
    hostPlants: text(raw.hostPlants),
    habitat: text(raw.habitat),
    method: text(raw.method),
    references: (Array.isArray(raw.references) ? raw.references : [])
      .filter((ref) => ref && typeof ref === 'object' && text(ref.url))
      .map((ref) => ({
        ...ref,
        id: text(ref.id) || newId(),
        url: text(ref.url),
        siteName: text(ref.siteName),
        note: text(ref.note),
      })),
    memo: typeof raw.memo === 'string' ? raw.memo : '',
    createdAt: text(raw.createdAt) || now,
    updatedAt: text(raw.updatedAt) || now,
  };
}

/** 入力されたURLを整える。http / https 以外や形式が正しくないものは null */
export function normalizeUrl(input) {
  const value = text(input);
  if (!value || /\s/.test(value)) return null;
  const hasOtherScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value) && !/^https?:\/\//i.test(value);
  if (hasOtherScheme) return null;
  const full = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(full).hostname.includes('.') ? full : null;
  } catch {
    return null;
  }
}

/** [6,7,8] → 「6〜8月」。年をまたぐ [1,2,12] は「12〜2月」 */
export function formatMonths(months) {
  if (months.length === 0) return '未登録';
  if (months.length === 12) return '通年';
  const runs = [];
  for (const month of months) {
    const last = runs.at(-1);
    if (last && last[1] === month - 1) last[1] = month;
    else runs.push([month, month]);
  }
  if (runs.length > 1 && runs[0][0] === 1 && runs.at(-1)[1] === 12) {
    const tail = runs.pop();
    runs[0][0] = tail[0];
    runs.push(runs.shift());
  }
  return runs.map(([from, to]) => (from === to ? `${from}月` : `${from}〜${to}月`)).join('・');
}
