import type { MapDefinition } from '../../types/game';
import { BEACH_MAP } from './beachMap';
import { CONTROL_ROOM_MAP } from './controlRoomMap';
import { JEWELRY_SHOP_MAP } from './jewelryShopMap';
import { OFFICE_MAP } from './officeMap';
import { PARTY_HOUSE_MAP } from './partyHouseMap';
import { ROOM_MAP } from './roomMap';
import { RESIDENTIAL_MAP } from './residentialMap';
import { SHRINE_MAP } from './shrineMap';
import { TOWN_MAP } from './townMap';

/**
 * 全マップの登録テーブル。
 * 新しいマップファイルを作ったらここに登録してください。
 */
export const MAPS: Record<string, MapDefinition> = {
  room: ROOM_MAP,
  town: TOWN_MAP,
  residential: RESIDENTIAL_MAP,
  shrine: SHRINE_MAP,
  party_house: PARTY_HOUSE_MAP,
  office: OFFICE_MAP,
  beach: BEACH_MAP,
  jewelry_shop: JEWELRY_SHOP_MAP,
  control_room: CONTROL_ROOM_MAP,
};
