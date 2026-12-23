// 保存データには id を使う。label は表示用なので後から変更できる。
export const CATEGORIES = [
  { id: 'longhorn', label: 'カミキリムシ' },
  { id: 'stag', label: 'クワガタムシ' },
  { id: 'jewel', label: 'タマムシ' },
  { id: 'diving', label: 'ゲンゴロウ' },
  { id: 'scarab', label: 'コガネムシ' },
  { id: 'ground', label: 'ゴミムシ' },
  { id: 'moth', label: 'ガ' },
  { id: 'other', label: 'その他・未分類' },
];

export const STATUSES = [
  { id: 'uncollected', label: '未採集' },
  { id: 'sighted', label: '目撃済み' },
  { id: 'collected', label: '採集済み' },
];

export const PRIORITIES = [
  { id: 'high', label: '高' },
  { id: 'medium', label: '中' },
  { id: 'low', label: '低' },
  { id: null, label: '未設定' },
];

export const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const LISTED_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10];
export const MONTH_FILTERS = [
  ...LISTED_MONTHS.map((month) => ({ id: month, label: `${month}月` })),
  { id: 'other', label: 'その他・未登録' },
];

/** 「その他・未登録」は、未登録と11月〜2月を含むものを指す */
export function matchesMonthFilter(insect, filterId) {
  if (filterId !== 'other') return insect.months.includes(filterId);
  return insect.months.length === 0 || insect.months.some((month) => !LISTED_MONTHS.includes(month));
}

export const labelOf = (options, id) => options.find((option) => option.id === id)?.label ?? '';
