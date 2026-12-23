// JSONの書き出しと読み込み。機能を追加したら SECTIONS に1行足すと対象に含まれる。
import { listInsects, normalizeInsect, saveInsects } from '../insects/index.js';

const APP = 'insect-notebook';
const FORMAT_VERSION = 1;

const SECTIONS = [
  { key: 'insects', label: '昆虫', list: listInsects, save: saveInsects, normalize: normalizeInsect, isValid: (item) => typeof item.name === 'string' && item.name.trim() !== '' },
];

export async function buildBackup() {
  const data = {};
  for (const section of SECTIONS) data[section.key] = await section.list();
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const json = JSON.stringify({ app: APP, formatVersion: FORMAT_VERSION, exportedAt: now.toISOString(), data }, null, 2);
  return new File([json], `insects-${stamp}.json`, { type: 'application/json' });
}

/** 内容を確かめるだけで、まだ保存はしない。問題があれば理由つきのエラーを投げる */
export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('JSONとして読み取れませんでした。ファイルが壊れているか、別の形式です。');
  }
  if (parsed?.app !== APP || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('このアプリから書き出したファイルではありません。');
  }
  if (!(parsed.formatVersion <= FORMAT_VERSION)) {
    throw new Error('新しい版のアプリで書き出されたファイルです。アプリを更新してから読み込んでください。');
  }
  const sections = SECTIONS.filter((section) => Array.isArray(parsed.data[section.key])).map((section) => {
    const source = parsed.data[section.key];
    const items = source.filter((item) => item && typeof item === 'object' && section.isValid(item)).map(section.normalize);
    return { section, items, skipped: source.length - items.length };
  });
  if (!sections.some(({ items }) => items.length)) throw new Error('読み込める昆虫データが入っていません。');
  return sections;
}

export async function restoreBackup(sections, options) {
  for (const { section, items } of sections) await section.save(items, options);
}
