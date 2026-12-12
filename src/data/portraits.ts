/**
 * dialogue の portraitId と話者名から立ち絵画像URLへ対応付けるデータ。
 * 画像は public/portraits/ 配下を参照し、未指定時の話者別既定キーもここで管理する。
 */
/** 会話・エンディングで利用する立ち絵URLと話者ごとの標準立ち絵を管理する。 */
export const PORTRAITS: Record<string, string> = {
  ayato_normal: '/portraits/ayato_normal.png',
  senior_normal: '/portraits/senior_normal.png',
  party_girl_normal: '/portraits/party_girl.png',
  party_girl_reaction: '/portraits/party_girl_reaction.png',
  party_girl_mekakusi: '/portraits/party_girl_mekakusi.png',
  party_friend_normal: '/portraits/party_yujin.png',
  party_guest_normal: '/portraits/party_yujinB.png',
  confession_man_normal: '/portraits/kokuhakuboy.png',
  kokuhakugirl_normal: '/portraits/kokuhakugirl-normal.png',
  kokuhakugirl_reaction: '/portraits/kokuhakugirl-reaction.png',
  konbini: '/portraits/konbini.png',
  konbini_kyaku: '/portraits/konbini_kyaku.png',
  jewelry_customer_normal: '/portraits/housekiten_mob.png',
  jewelry_thief_normal: '/portraits/dorobou.png',
  jewelry_guard_normal: '/portraits/police.png',
};

export const SPEAKER_DEFAULT_PORTRAITS: Record<string, string> = {
  綾人: 'ayato_normal',
  先輩プログラマー: 'senior_normal',
  少女: 'party_girl_normal',
  友人: 'party_friend_normal',
  友人B: 'party_guest_normal',
  告白する男性: 'confession_man_normal',
  告白される女性: 'kokuhakugirl_normal',
  店員: 'konbini',
  一般客: 'jewelry_customer_normal',
  一般客2: 'jewelry_customer_normal',
  泥棒: 'jewelry_thief_normal',
  警備員: 'jewelry_guard_normal',
};
