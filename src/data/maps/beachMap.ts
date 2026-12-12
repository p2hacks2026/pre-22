/**
 * 告白イベントの舞台となる夕凪の浜辺。告白する男性・女性を配置し、西側の複数マスから町へ戻る。
 * タイル記号：~ 水、w 波打ち際、s 砂浜、B 町への浜辺ゲート。
 */
/** 浜辺マップの地形、告白イベントの人物配置、町へ戻る出口を定義する。 */
import type { MapDefinition } from '../../types/game';

export const BEACH_MAP: MapDefinition = {
  id: 'beach',
  name: '夕凪の浜辺',
  subtitle: 'EVENT 02 // UNEXPECTED CONFESSION',
  layout: [
    '~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~',
    '~~~wwwwwwwwww~~~',
    '~~ssssssssssss~~',
    '~ssssssssssssss~',
    '~ssssssssssssss~',
    'Bssssssssssssss~',
    'Bssssssssssssss~',
    'Bssssssssssssss~',
    '~~~~sssssssssss~',
    '~~~~~~~~~~~~~~~~',
  ],
  legend: {
    '~': { kind: 'water', solid: true },
    w: { kind: 'shoreline', solid: false },
    s: { kind: 'sand', solid: false },
    B: { kind: 'beach_gate', solid: true },
  },
  npcs: [
    {
      id: 'confession_man',
      name: '告白する男性',
      tx: 6,
      ty: 5,
      dir: 'right',
      spriteId: 'confession_man',
      dialogueId: 'confession_event',
    },
    {
      id: 'confession_woman',
      name: '告白される女性',
      tx: 8,
      ty: 5,
      dir: 'left',
      spriteId: 'confession_woman',
      dialogueId: 'confession_event_woman',
    },
  ],
  interactables: [],
  warps: [
    ...[6, 7, 8].map((ty, index) => ({
      id: `beach_to_town_${index}`,
      tx: 0,
      ty,
      targetMapId: 'town',
      targetTx: 13 + index,
      targetTy: 12,
      targetDir: 'up' as const,
      requireEnter: true,
    })),
  ],
};
