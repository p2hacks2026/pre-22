import type { MapDefinition } from '../../types/game';
import { PARTY_HOUSE_MAP } from './partyHouseMap';
import { ROOM_MAP } from './roomMap';
import { SHRINE_MAP } from './shrineMap';
import { TOWN_MAP } from './townMap';

/**
 * 全マップの登録テーブル。
 * 新しいマップファイルを作ったらここに登録してください。
 */
export const MAPS: Record<string, MapDefinition> = {
  room: ROOM_MAP,
  town: TOWN_MAP,
  shrine: SHRINE_MAP,
  party_house: PARTY_HOUSE_MAP,
};
