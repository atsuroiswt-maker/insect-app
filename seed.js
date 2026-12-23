// 初期登録リスト。和名と分類だけを登録し、学名・発生時期などは推測で埋めない。
import { normalizeInsect } from './model.js';

const INITIAL = [
  ['トゲフタオタマムシ', 'jewel'],
  ['エゾゲンゴロウモドキモドキ', 'diving'],
  ['オオイチモンジシマゲンゴロウ', 'diving'],
  ['メススジゲンゴロウ', 'diving'],
  ['オオチャイロハナムグリ', 'scarab'],
  ['ヒメオオクワガタ', 'stag'],
  ['ツジウス等ヒゲナガコバネカミキリ系', 'longhorn', true],
  ['ヒラヤマコブハナカミキリ', 'longhorn'],
  ['イッシキキモンカミキリ', 'longhorn'],
  ['ヘリウスハナカミキリ', 'longhorn'],
  ['ミヤマツヤハダクワガタ', 'stag'],
  ['ルリクワガタ', 'stag'],
  ['春の三大蛾', 'moth', true],
  ['セアカオサムシ', 'ground'],
  ['オオヒョウタンゴミムシ', 'ground'],
];

export function seedInsects() {
  const base = Date.now();
  return INITIAL.map(([name, category, isGroup = false], i) => {
    const at = new Date(base + i).toISOString(); // 登録順を保つため1ミリ秒ずつずらす
    // IDを固定し、別の端末へ取り込んだときに同じ昆虫が二重にならないようにする
    return normalizeInsect({
      id: `initial-${String(i + 1).padStart(2, '0')}`, name, category, isGroup, createdAt: at, updatedAt: at,
    });
  });
}
