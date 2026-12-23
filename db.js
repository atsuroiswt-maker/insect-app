// IndexedDB の共通処理。機能ごとの保存処理は各 features/*/repository.js に置く。
import { seedInsects } from '../features/insects/seed.js';

const DB_NAME = 'insect-notebook';

// 版ごとの移行処理。配列の n 番目が版 n+1 への移行にあたる。
// 機能を追加するときは末尾に関数を足す（公開済みの移行処理は書き換えない）。
// 例: 樹木   (db) => { db.createObjectStore('trees', { keyPath: 'id' }); }
//     紐づけ (db) => { insectId と treeId を持つ insectTreeLinks ストアを作る }
const MIGRATIONS = [
  (db) => {
    const insects = db.createObjectStore('insects', { keyPath: 'id' });
    db.createObjectStore('meta', { keyPath: 'key' });
    // 初期データはDB作成時の一度だけ登録する。削除した昆虫が復活することはない。
    for (const insect of seedInsects()) insects.add(insect);
  },
];

let opening = null;

function open() {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, MIGRATIONS.length);
    request.onupgradeneeded = (event) => {
      for (let v = event.oldVersion; v < MIGRATIONS.length; v += 1) {
        MIGRATIONS[v](request.result, request.transaction);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = null; };
      db.onclose = () => { opening = null; };
      resolve(db);
    };
    request.onerror = () => { opening = null; reject(request.error); };
  });
  return opening;
}

/**
 * 1つのトランザクションで処理する。work には store と、戻り値を決める done を渡す。
 * 途中で失敗した場合は全体が取り消される。
 */
export async function transact(storeName, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('保存が中断されました'));
    work(tx.objectStore(storeName), (value) => { result = value; });
  });
}

export function readAll(storeName) {
  return transact(storeName, 'readonly', (store, done) => {
    const request = store.getAll();
    request.onsuccess = () => done(request.result);
  });
}

export function readOne(storeName, key) {
  return transact(storeName, 'readonly', (store, done) => {
    const request = store.get(key);
    request.onsuccess = () => done(request.result ?? null);
  });
}

export async function getMeta(key) {
  return (await readOne('meta', key))?.value ?? null;
}

export function setMeta(key, value) {
  return transact('meta', 'readwrite', (store) => { store.put({ key, value }); });
}
