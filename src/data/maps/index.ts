/**
 * ゲームで利用する全マップIDとマップ定義を集約し、マップ切り替え時の参照元となる。
 * 新しいマップは個別ファイルで定義し、ここで import して MAPS に登録する。
 */
import type { MapDefinition } from '../../types/game';
import { BEACH_MAP } from './beachMap';
import { CONVENIENCE_STORE_MAP } from './convenienceStoreMap';
import { CONTROL_ROOM_MAP } from './controlRoomMap';
import { JEWELRY_SHOP_MAP } from './jewelryShopMap';
import { OFFICE_MAP } from './officeMap';
import { PARTY_HOUSE_MAP } from './partyHouseMap';
import { ROOM_MAP } from './roomMap';
import { RESIDENTIAL_MAP } from './residentialMap';
import { TOWN_MAP } from './townMap';

/**
 * 全マップの登録テーブル。
 * 新しいマップファイルを作ったらここに登録してください。
 */
export const MAPS: Record<string, MapDefinition> = {
  room: ROOM_MAP,
  town: TOWN_MAP,
  convenience_store: CONVENIENCE_STORE_MAP,
  residential: RESIDENTIAL_MAP,
  party_house: PARTY_HOUSE_MAP,
  office: OFFICE_MAP,
  beach: BEACH_MAP,
  jewelry_shop: JEWELRY_SHOP_MAP,
  control_room: CONTROL_ROOM_MAP,
};
