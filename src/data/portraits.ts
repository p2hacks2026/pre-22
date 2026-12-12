/** 会話・エンディングで利用する立ち絵URLと話者ごとの標準立ち絵を管理する。 */
export const PORTRAITS: Record<string, string> = {
  ayato_normal: '/portraits/ayato_normal.png',
  senior_normal: '/portraits/senior_normal.png',
  // TODO(portrait): Add friend and guest files under public/portraits to enable their portraits.
  party_girl_normal: '/portraits/party_girl.png',
  party_girl_reaction: '/portraits/party_girl_reaction.png',
  party_friend_normal: '/portraits/party_friend_normal.png',
  party_guest_normal: '/portraits/party_guest_normal.png',
  confession_man_normal: '/portraits/kokuhakuboy.png',
  kokuhakugirl_normal: '/portraits/kokuhakugirl-normal.png',
  kokuhakugirl_reaction: '/portraits/kokuhakugirl-reaction.png',
  konbini: '/portraits/konbini.png',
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
};
