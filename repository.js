// 昆虫データの読み書き。画面やほかの機能はIndexedDBを直接触らず、ここを使う。
import { readAll, readOne, transact } from '../../core/db.js';
import { normalizeInsect } from './model.js';

const STORE = 'insects';

export const listInsects = () => readAll(STORE);
export const getInsect = (id) => readOne(STORE, id);

export async function createInsect(fields) {
  const insect = normalizeInsect(fields);
  await transact(STORE, 'readwrite', (store) => { store.add(insect); });
  requestPersistence();
  return insect;
}

/** 指定した項目だけを更新する。対象がなければ何もせず null を返す */
export async function updateInsect(id, patch) {
  const updated = await transact(STORE, 'readwrite', (store, done) => {
    const request = store.get(id);
    request.onsuccess = () => {
      if (!request.result) { done(null); return; }
      const next = normalizeInsect({
        ...request.result, ...patch, id, updatedAt: new Date().toISOString(),
      });
      store.put(next);
      done(next);
    };
  });
  requestPersistence();
  return updated;
}

export function deleteInsect(id) {
  return transact(STORE, 'readwrite', (store) => { store.delete(id); });
}

/** まとめて保存する。replace が true なら既存データをすべて消してから入れる */
export function saveInsects(insects, { replace = false } = {}) {
  return transact(STORE, 'readwrite', (store) => {
    if (replace) store.clear();
    for (const insect of insects) store.put(insect);
  });
}

// 空き容量が減ったときに、ブラウザがデータを自動で消さないよう求める
let asked = false;
function requestPersistence() {
  if (asked) return;
  asked = true;
  navigator.storage?.persist?.().catch(() => {});
}
