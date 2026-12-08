/**
 * ドット絵スプライト・カラーパレット素材定義。
 * 外部PNG画像に差し替える前の仮素材として、VSCode上で色やドット配列を直接編集できます。
 */

export interface CharacterPalette {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accent: string;
}

export const CHARACTER_PALETTES: Record<string, CharacterPalette> = {
  player: {
    skin: '#f6cfa6',
    hair: '#1e293b', // 30歳プログラマー：黒髪＋眼鏡/パーカー風
    shirt: '#2563eb',
    pants: '#334155',
    accent: '#38bdf8',
  },
  guard: {
    skin: '#f1c27d',
    hair: '#94a3b8',
    shirt: '#dc2626',
    pants: '#475569',
    accent: '#fbbf24',
  },
  villager: {
    skin: '#f6cfa6',
    hair: '#a16207',
    shirt: '#16a34a',
    pants: '#3f3f46',
    accent: '#a7f3d0',
  },
  party_girl: {
    skin: '#f8d3b5',
    hair: '#d94682',
    shirt: '#fff1f2',
    pants: '#7c3aed',
    accent: '#f9a8d4',
  },
  party_friend: {
    skin: '#f1c7a5',
    hair: '#1e3a5f',
    shirt: '#38bdf8',
    pants: '#1e40af',
    accent: '#fb923c',
  },
  party_guest: {
    skin: '#e8b88f',
    hair: '#4b2e1f',
    shirt: '#f97316',
    pants: '#44403c',
    accent: '#a3e635',
  },
};

export const TILE_COLORS = {
  void: '#090d16',
  floor_wood_a: '#6b4c35',
  floor_wood_b: '#5e412c',
  floor_rug: '#8b2e3b',
  floor_rug_border: '#c25967',
  wall_room_top: '#262b44',
  wall_room_front: '#3a4466',
  grass_a: '#2d6a4f',
  grass_b: '#357a5b',
  path_a: '#c2a878',
  path_b: '#b49866',
  water_a: '#1d4ed8',
  water_b: '#2563eb',
  wall_stone_top: '#334155',
  wall_stone_front: '#475569',
  shrine_floor_a: '#1e293b',
  shrine_floor_b: '#273549',
};
