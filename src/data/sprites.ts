/**
 * ドット絵スプライト・カラーパレット素材定義。
 * 外部PNG画像に差し替える前の仮素材として、VSCode上で色やドット配列を直接編集できます。
 * フィールド上のキャラクター配色を管理し、party_girl・senior・confession_*・konbini_* などは立ち絵と色調を揃える。
 * マップの NPC spriteId と CHARACTER_PALETTES のキーを対応させ、タイル色は TILE_COLORS で管理する。
 */

export interface CharacterPalette {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accent: string;
  eyes?: string;
  headwear?: string;
  faceCover?: string;
  detail?: string;
  accessory?: string;
}

export const CHARACTER_PALETTES: Record<string, CharacterPalette> = {
  player: {
    skin: '#f8e6d9',
    hair: '#24212f',
    shirt: '#343442',
    pants: '#493a36',
    accent: '#30427f',
  },
  jewelry_guard: {
    skin: '#E6D5C6',
    hair: '#221713',
    shirt: '#B2D6E6',
    pants: '#353B53',
    accent: '#1D3956',
    eyes: '#5067B5',
    headwear: '#11132B',
    detail: '#A2975F',
    accessory: '#A9B284',
  },
  jewelry_thief: {
    skin: '#FFCBA2',
    hair: '#2F3034',
    shirt: '#20263E',
    pants: '#0F102D',
    accent: '#4F4F4F',
    eyes: '#0F102D',
    headwear: '#2F3034',
    faceCover: '#4F4F4F',
  },
  jewelry_customer: {
    skin: '#FAF2EF',
    hair: '#6D7C93',
    shirt: '#405396',
    pants: '#6F5B51',
    accent: '#4F2531',
    eyes: '#E8DB4A',
  },
  villager: {
    skin: '#f6cfa6',
    hair: '#a16207',
    shirt: '#16a34a',
    pants: '#3f3f46',
    accent: '#a7f3d0',
  },
  senior: {
    skin: '#eac4a1',
    hair: '#94a3b8',
    shirt: '#334155',
    pants: '#1e293b',
    accent: '#38bdf8',
  },
  confession_man: {
    skin: '#E8BEA2',
    hair: '#231A16',
    shirt: '#DDD7D5',
    pants: '#33241F',
    accent: '#3B6342',
  },
  confession_woman: {
    skin: '#f8d7bd',
    hair: '#a66a56',
    shirt: '#f1f0f8',
    pants: '#e7e5ef',
    accent: '#174b2a',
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
  konbini: {
    skin: '#F3EAE8',
    hair: '#C9A866',
    shirt: '#F3EEE8',
    pants: '#477759',
    accent: '#274739',
    eyes: '#6E5438',
  },
  konbini_customer: {
    skin: '#FDE3CD',
    hair: '#685732',
    shirt: '#7C7C7C',
    pants: '#465E69',
    accent: '#333333',
    eyes: '#000000',
  },
  resident_1: {
    skin: '#f6cfa6',
    hair: '#713f12',
    shirt: '#be123c',
    pants: '#3f3f46',
    accent: '#fda4af',
  },
  resident_2: {
    skin: '#e9b98f',
    hair: '#1e3a5f',
    shirt: '#0369a1',
    pants: '#292524',
    accent: '#7dd3fc',
  },
  resident_3: {
    skin: '#f1c7a5',
    hair: '#365314',
    shirt: '#7c3aed',
    pants: '#334155',
    accent: '#d8b4fe',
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
  sand_a: '#e9c77b',
  sand_b: '#d9b66d',
  shoreline: '#b7e6ed',
  residential_gate: '#4a2c18',
  beach_gate: '#0f766e',
  wall_stone_top: '#334155',
  wall_stone_front: '#475569',
  jewelry_wall: '#18181b',
  jewelry_wall_front: '#222226',
  jewelry_wall_trim: '#52525b',
  control_floor_a: '#1e293b',
  control_floor_b: '#273549',
};
