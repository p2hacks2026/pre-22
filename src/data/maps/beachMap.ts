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
    '~ssssssssssssss~',
    '~ssssssssssssss~',
    '~ssssssssssssss~',
    '~ssssssssssssss~',
    '~~~~~wwwwww~~~~~',
  ],
  legend: {
    '~': { kind: 'water', solid: true },
    w: { kind: 'shoreline', solid: false },
    s: { kind: 'sand', solid: false },
  },
  npcs: [
    {
      id: 'confession_man',
      name: '告白する男性',
      tx: 6,
      ty: 7,
      dir: 'right',
      spriteId: 'confession_man',
      dialogueId: 'confession_event',
    },
    {
      id: 'confession_woman',
      name: '告白される女性',
      tx: 9,
      ty: 7,
      dir: 'left',
      spriteId: 'confession_woman',
      dialogueId: 'confession_event',
    },
  ],
  interactables: [],
  warps: [
    ...[6, 7, 8].map((tx, index) => ({
      id: `beach_to_town_${index}`,
      tx,
      ty: 10,
      targetMapId: 'town',
      targetTx: 14 + index,
      targetTy: 12,
      targetDir: 'up' as const,
      requireEnter: false,
    })),
  ],
};
