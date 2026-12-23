// 昆虫機能の窓口。ほかの機能はこのファイルから読み込む。
import { listView } from './list-view.js';
import { detailView } from './detail-view.js';
import { formView } from './form-view.js';

export { listInsects, getInsect, saveInsects } from './repository.js';
export { normalizeInsect } from './model.js';
export { insectsInMonth } from './query.js';
export { cardList } from './components.js';
export { presetFilters } from './list-view.js';
export { MONTHS, STATUSES } from './constants.js';

export const insectRoutes = [
  { path: '/insects', view: listView },
  { path: '/insects/new', view: formView },
  { path: '/insects/:id/edit', view: formView },
  { path: '/insects/:id', view: detailView },
];
