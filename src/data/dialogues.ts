/**
 * ゲーム内イベントの会話、状態に応じた分岐、演出トリガーを定義する。
 * ルート条件は GameState、立ち絵差分は portraits.ts、エンディング判定は endings.ts を参照する。
 */
import type { GameState, InteractionResult } from '../types/game';
import { isTownAllFixed } from './endings';

/**
 * NPCとの会話やイベント分岐の定義。
 * state（ゲーム状態）を参照して、コード書き換え前後のセリフ変化や分岐を記述します。
 */
export const DIALOGUES: Record<string, (state: GameState) => InteractionResult> = {
  // オフィス導入：未修正のゲームを調べる依頼を受けて自室へ向かう（この導入会話に修正後分岐はない）。
  office_senior: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: 'シーン',
        text: '開発オフィス。デスクにはテスト用PCと、起動前のゲームが並んでいる。',
      },
      {
        speaker: '先輩プログラマー',
        text: 'ちょっとゲーム内の動作確認をお願いしてもいい？昨日コードを整理したんだけど、念のため確認しておいてほしいんだ。',
      },
      {
        speaker: '綾人',
        text: 'もちろんです。デバッグモードで起動して、ひと通り確認してみます。',
      },
      {
        speaker: '先輩プログラマー',
        text: '助かるよ。まずは boot_sequence.js を実行して、デバッグモードでゲーム世界にログインしてくれ。',
      },
    ],
  }),

  first_home_exit: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '綾人',
        text: '「よし、まずはあそこの家から確認してみるか。」',
      },
    ],
  }),

  // パーティー：修正前は予想外でも少女が驚かず、修正後は祝福に驚いて成功する。
  // 目隠し中・通常時・驚いた時で party_girl の立ち絵差分が切り替わる。
  surprise_party_start: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '少女',
        text: '急に目隠しなんてしてどうしたの？',
        portraitId: 'party_girl_mekakusi',
      },
      {
        speaker: '友人',
        text: '目隠し取っていいよ！',
        portraitId: 'party_friend_normal',
      },
      { speaker: '一同', text: 'お誕生日おめでとう！！' },
      {
        speaker: '少女',
        text: 'わー、ありがとうございます。',
        portraitId: 'party_girl_normal',
      },
      { speaker: '友人', text: 'えっと…びっくりした？' },
      {
        speaker: '少女',
        text: 'いいえ。全く予想してなかったけど。',
        portraitId: 'party_girl_normal',
      },
      { speaker: '綾人', text: 'それをびっくりしたって言うんじゃ…？' },
      {
        speaker: '綾人',
        text: '（本来驚くべき人が全く驚いていない。おかしいな）',
      },
      {
        speaker: '綾人',
        text: '（そうだ、開発用PCを開いてコードの確認をしよう）',
      },
    ],
    effect: (state) => {
      state.surpriseParty.started = true;
      state.surpriseParty.phase = 'party_started';
    },
  }),

  surprise_party_house_friend: (state) =>
    surprisePartyResponse(state, 'friend'),

  surprise_party_girl: (state) =>
    surprisePartyResponse(state, 'girl'),

  surprise_party_guest: (state) =>
    surprisePartyResponse(state, 'guest'),

  surprise_party_reaction: (state) =>
    surprisePartyResponse(state, 'girl'),

  surprise_party_pc: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '綾人',
        text: '（なるほど、今のコードは予想していた出来事と実際に起きたことを比較して、少女の反応を決めているみたいだ）',
      },
      {
        speaker: '綾人',
        text: '（今のコードでは、2つの出来事が等しい時に驚くようになっている）',
      },
      {
        speaker: '綾人',
        text: '（でも、驚くのは予想と違うことが起きたときだよな？）',
      },
    ],
    effect: (state) => {
      state.surpriseParty.pcOpenedForParty = true;
    },
  }),

  // 告白：修正前は告白に無反応、修正後は女性が驚いて会話が続く。
  // 女性の通常立ち絵から kokuhakugirl_reaction へ切り替わり、右側に表示される。
  confession_event: (state) => confessionDialogue(state),

  confession_event_woman: (state) => confessionDialogue(state, true),

  // 住宅街：修正前は平凡な出来事に過剰反応し、魚の落下には無反応。
  // 修正後は日常の反応が落ち着き、魚の落下には住民が驚く。
  overreact_residents: (state) => overreactResidentsDialogue(state),

  // 宝石店：修正前は客を逮捕し泥棒を見逃す。修正後は泥棒を止め、客に接客する。
  // 会話後の警備員・客・泥棒の台詞も fixed 状態で切り替わる。
  kind_guard_event: (state) => kindGuardDialogue(state),

  // コンビニ：修正前は支払い後に在庫を全て渡し、修正後は購入分だけ受け渡す。
  // 客の立ち絵は konbini_kyaku を指定する会話行で表示される。
  convenience_store_clerk: (state) => convenienceStoreClerkDialogue(state),

  convenience_store_customer: (state) => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '客',
        text: state.convenienceStore.fixed
          ? 'ありがとうございました。'
          : 'すみません、レジお願いします。',
        portraitId: 'konbini_kyaku',
      },
    ],
  }),

  kind_guard_thief: (state) => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '泥棒',
        text: state.kindGuard.fixed
          ? 'もうこのお店では盗みません…！'
          : 'こんにちはー',
      },
    ],
  }),

  kind_guard_customer: (state) => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '一般客',
        text: state.kindGuard.fixed
          ? 'このお店、安心して買い物できるようになったんですね！'
          : 'こんにちはー',
      },
    ],
  }),

  // 管制室・エンディング：診断結果と先輩の修正有無を経て複数の結末に分岐する。
  // 街の全イベント修正状態も結末選択に影響し、先輩の反応差分を切り替える。
  control_room_direction: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '綾人',
        text: '「一通りの不具合は直せたな。次は北側にある管制室へ行ってみよう。」',
      },
    ],
  }),

  control_room_intro: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: '綾人',
        text: '（不具合が多すぎる……。先輩はエラーが出ていないと言っていたはずだ。）',
      },
      {
        speaker: '綾人',
        text: '（もう一度、システム全体を確認してみよう。）',
      },
      {
        speaker: '綾人',
        text: 'そこの管理ログ端末を確認しよう。',
      },
    ],
    effect: (state) => {
      state.controlRoom.diagnosticsStarted = true;
    },
  }),

  /** 端末の診断状態と先輩出現状態に応じて管理ログを表示する。 */
  control_room_log: (state) => {
    if (!state.controlRoom.diagnosticsComplete) {
      return {
        sfx: 'talk',
        lines: [
          {
            speaker: '管理ログ端末',
            text: '管理ログ端末を起動します。エラー検知システムを実行してください。',
          },
        ],
        eventId: 'open_system_diagnostics',
        effect: (currentState) => {
          currentState.controlRoom.managementLogSeen = true;
        },
      };
    }

    if (state.controlRoom.seniorAvailable) {
      return {
        sfx: 'talk',
        lines: [{ speaker: '管理ログ端末', text: '再調査は完了している。' }],
      };
    }

    return {
      sfx: 'unlock',
      lines: [
        {
          speaker: '管理ログ',
          text: '不要な記号を削除しました。変更者：先輩',
        },
        {
          speaker: '綾人',
          text: 'やっぱり先輩かよ！！！！',
        },
      ],
      eventId: 'control_room_reinspection_complete',
      effect: (currentState) => {
        currentState.controlRoom.managementLogSeen = true;
      },
    };
  },

  control_room_bookshelf: (state) => ({
    sfx: state.controlRoom.hasHint ? 'talk' : 'unlock',
    lines: [
      {
        speaker: '本棚',
        text: state.controlRoom.hasHint
          ? 'プログラムのヒントが載った本棚だ。'
          : '本棚から、プログラムのヒントが書かれたメモを見つけた。',
      },
      ...(state.controlRoom.hasHint
        ? []
        : [
            {
              speaker: 'システム',
              text: 'ヒントを取得しました。PCエディタで確認できます。',
            },
          ]),
    ],
    effect: (currentState) => {
      if (currentState.controlRoom.hasHint) return;
      currentState.controlRoom.hasHint = true;
      if (!currentState.inventory.includes('control_room_hint')) {
        currentState.inventory.push('control_room_hint');
      }
    },
  }),

  diagnostics_result: (state) => diagnosticsResultDialogue(state),

  control_room_senior: (state) => controlRoomSeniorDialogue(state),

  senior_reaction: (state) => seniorReactionDialogue(state),

  senior_unfixed_reaction: (state) => seniorUnfixedReactionDialogue(state),

  senior_editor_instructions: () => ({
    sfx: 'talk',
    lines: [
      {
        speaker: 'システム',
        text: 'これまでと同じように、コードを修正することで先輩の反応を変えることができる。',
      },
      {
        speaker: 'システム',
        text: 'ただし今回のデバッグはこれまでと違い、必須ではない',
      },
      {
        speaker: 'システム',
        text: '先輩を修正しないのであれば、コードを修正せずに閉じよう',
      },
      {
        speaker: 'システム',
        text: '先輩を修正するかどうかはあなた次第',
      },
    ],
  }),

};

/** SYSTEM DIAGNOSTICS の実行結果に応じて、次に確認すべき条件または管理ログを案内する。 */
function diagnosticsResultDialogue(state: GameState): InteractionResult {
  const report = state.controlRoom.lastDiagnostics;
  if (!report) {
    return {
      sfx: 'alert',
      lines: [
        {
          speaker: 'システム',
          text: '診断結果が見つかりません。エラー検知システムを実行してください。',
        },
      ],
    };
  }

  if (report.abnormalSystems === 0 && report.errorCount === 0) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '綾人', text: '……?' },
        { speaker: '綾人', text: 'いや、たくさんあったよね？' },
        { speaker: '綾人', text: '私がさっきまで直してたのは何だったんだ？' },
        {
          speaker: '綾人',
          text: 'もしかして、このエラー検知システム自体にも不具合が起きているんじゃないか？',
        },
      ],
    };
  }

  if (report.abnormalSystems === 1 && report.errorCount === 0) {
    return {
      sfx: 'talk',
      lines: [
        {
          speaker: '綾人',
          text: '各システム内のエラー件数は正しく数えられるようになった！しかし、異常なシステムが存在しているのに、エラー総件数が0件になっている。調査結果を集計する際の条件式をもう一度確認してみよう。',
        },
      ],
    };
  }

  if (report.abnormalSystems === 4 && report.errorCount === 114) {
    return {
      sfx: 'talk',
      lines: [
        {
          speaker: '綾人',
          text: '調査結果を集計する処理は正しくなった！しかし、正常に動作しているマップ管理プログラムからもエラーが検出されている。どのような項目をエラーとして数えているのかもう一度確認してみよう！',
        },
      ],
    };
  }

  if (report.abnormalSystems === 3 && report.errorCount === 430) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '綾人', text: '……え？430件！？' },
        { speaker: '綾人', text: 'いやいやいや、いくらなんでも多すぎでしょ！！' },
        {
          speaker: '綾人',
          text: '先輩、ちょっとコードを整理したって言ってたけど、何をしたらそうなるんだよ',
        },
        {
          speaker: '綾人',
          text: 'エラーが出てないんじゃなくて、検出できてなかっただけじゃん！',
        },
        {
          speaker: '綾人',
          text: '俺さっきから、「！」しか書き足してなくない！？',
        },
        {
          speaker: '綾人',
          text: 'この世界のプログラムから「！」が消えていることなのか？',
        },
        {
          speaker: '綾人',
          text: '昨日コードを整理したって言ってた先輩……もう一度管理ログを調べてみよう。',
        },
      ],
    };
  }

  return {
    sfx: 'talk',
    lines: [
      {
        speaker: '綾人',
        text: `調査結果は異常システム ${report.abnormalSystems} / 4、エラー ${report.errorCount} 件。2つの条件を見直してみよう。`,
      },
    ],
  };
}

/** 管理ログを確認した後に行う先輩との会話。最後の行を閉じると専用コードを開く。 */
function controlRoomSeniorDialogue(state: GameState): InteractionResult {
  if (
    state.controlRoom.seniorScriptOpened &&
    !state.controlRoom.seniorDecisionMade
  ) {
    state.controlRoom.seniorDecisionMade = true;
    return state.controlRoom.isSeniorFixed
      ? seniorReactionDialogue(state)
      : seniorUnfixedReactionDialogue(state);
  }

  if (state.controlRoom.seniorSurprised) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '先輩プログラマー', text: 'エラー検知の条件、直さないと……！' },
      ],
    };
  }

  return {
    sfx: 'talk',
    lines: [
      { speaker: '綾人', text: '先輩！！！' },
      { speaker: '先輩プログラマー', text: 'あ、お疲れ様。デバッグ終わった？' },
      { speaker: '綾人', text: '終わるわけないじゃないですか！！' },
      { speaker: '先輩プログラマー', text: '何か不具合でもあった？' },
      { speaker: '綾人', text: 'エラーが430件です。' },
      { speaker: '先輩プログラマー', text: 'そうなんだ。' },
      { speaker: '綾人', text: '430件ですよ！？' },
      { speaker: '先輩プログラマー', text: 'うん、聞こえてるよ。' },
      { speaker: '綾人', text: 'しかも、原因が分かったんです。' },
      { speaker: '先輩プログラマー', text: 'お、さすがだね。何だったの？' },
      { speaker: '綾人', text: '先輩です。' },
      { speaker: '先輩プログラマー', text: '私か。' },
      { speaker: '綾人', text: '昨日、プログラムから「！」を全部削除しましたよね？' },
      { speaker: '先輩プログラマー', text: 'ああ、それね。' },
      { speaker: '先輩プログラマー', text: 'なんか余計な記号がいっぱいあったからね。' },
      { speaker: '綾人', text: '全然余計じゃないですよ！！！' },
      { speaker: '先輩プログラマー', text: 'そうだったんだ。ごめんね。' },
      { speaker: '綾人', text: '……先輩、今の状況に驚かないんですか？' },
      { speaker: '先輩プログラマー', text: 'うーん、予想外ではあったかな。' },
      {
        speaker: '綾人',
        text: '（この反応、どこかで見たことがあるぞ。サプライズパーティーの少女と全く同じだ。まさか、先輩自身のプログラムからも「！」が消えているのか？）',
      },
      { speaker: '綾人', text: '先輩、ちょっと失礼します。' },
      { speaker: '先輩プログラマー', text: 'え？' },
    ],
    effect: (currentState) => {
      currentState.controlRoom.seniorCodeUnlocked = true;
    },
  };
}

/** 修正済みコードで驚いた先輩の会話。街の修正状態に応じてEND1またはEND3へ進む。 */
function seniorReactionDialogue(state: GameState): InteractionResult {
  if (!state.controlRoom.seniorSurprised) {
    return {
      sfx: 'talk',
      lines: [
        {
          speaker: '綾人',
          text: '先輩の反応はまだ変わっていない。コードをもう一度確認しよう。',
        },
      ],
    };
  }

  // 街に未修正イベントが残る場合は、ゲームを完成扱いにするEND3の会話へ分岐する。
  if (!isTownAllFixed(state)) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '綾人', text: '（これで先輩は戻るはず）' },
        { speaker: '先輩プログラマー', text: 'エラー430件！？！？' },
        { speaker: '綾人', text: 'だからそういってるじゃないですか！' },
        { speaker: '先輩プログラマー', text: 'うーーんそうだねぇ……' },
        {
          speaker: '先輩プログラマー',
          text: '仕方ない。一旦エラーの件はおいておくとして、街の動作確認は終わった？',
        },
        { speaker: '綾人', text: 'いえ、まだ一部残ってます' },
        {
          speaker: '先輩プログラマー',
          text: 'そっか、今まで確認した中では、どんな不具合があったの？',
        },
        {
          speaker: '綾人',
          text: '住民が本来とは違う行動をしたり、反応が変だったりですね',
        },
        {
          speaker: '先輩プログラマー',
          text: 'それで、住民のお悩みはどうやって解決したの？',
        },
        {
          speaker: '綾人',
          text: '住民のコードを直接書き換えて、正常に動作するようにしました',
        },
        { speaker: '先輩プログラマー', text: 'へぇ、面白そうだね' },
        { speaker: '綾人', text: '……面白そう？' },
        {
          speaker: '先輩プログラマー',
          text: '実際、デバッグしてて楽しかった？',
        },
        { speaker: '綾人', text: 'まあ、それなりには…' },
        { speaker: '先輩プログラマー', text: 'じゃあこのまま発売しちゃおうか！！' },
        { speaker: '綾人', text: 'は？？' },
        {
          speaker: '先輩プログラマー',
          text: 'プレイヤー自身がプログラムを書き換えて、住民のお悩みを解決するゲーム！',
        },
        {
          speaker: '先輩プログラマー',
          text: 'プログラミングの勉強にもなるし、面白そうじゃない？',
        },
        { speaker: '綾人', text: 'いや、でも不具合がまだたくさん残ってますよ？' },
        { speaker: '先輩プログラマー', text: '不具合がないとゲームにならないじゃん' },
        { speaker: '綾人', text: '……' },
        {
          speaker: '先輩プログラマー',
          text: 'しかもデバッグモードももう実装されてるから、ほとんど完成してるね！！',
        },
        { speaker: '先輩プログラマー', text: 'うん！これで行こう！' },
        {
          speaker: '綾人',
          text: 'いや、そもそもデバッグモードは開発者向けですし…',
        },
        { speaker: '綾人', text: 'なにより、私は何のためにデバッグしてたんですか？' },
        { speaker: '先輩プログラマー', text: '動作確認？' },
        { speaker: '綾人', text: 'そういうことじゃないです！！！！！！' },
      ],
      triggerEndingId: 'end3_complete_game',
    };
  }

  return {
    sfx: 'talk',
    lines: [
      { speaker: '綾人', text: '（これで先輩も戻るはず）' },
      { speaker: '先輩プログラマー', text: '……。' },
      { speaker: '先輩プログラマー', text: '………。' },
      { speaker: '先輩プログラマー', text: 'え？エラー430件？' },
      { speaker: '綾人', text: 'はい。' },
      { speaker: '先輩プログラマー', text: '私が原因？' },
      { speaker: '綾人', text: 'はい。' },
      { speaker: '先輩プログラマー', text: '昨日のコード整理で？' },
      { speaker: '綾人', text: 'はい。' },
      { speaker: '先輩プログラマー', text: '………………。' },
      { speaker: '先輩プログラマー', text: 'ええええええええええええええええええ！！！！！！' },
      { speaker: '綾人', text: 'やっと驚いた！' },
      { speaker: '先輩プログラマー', text: 'ど、どうしよう！？これ全部直さないと！！' },
      { speaker: '綾人', text: '頑張ってください^ ^' },
      { speaker: '先輩プログラマー', text: 'えっ？一緒に直してくれないの！？' },
      { speaker: '綾人', text: '私への依頼は動作確認とデバッグでしたよね？' },
      { speaker: '綾人', text: '原因は特定したので、私の仕事は終わりです。' },
      { speaker: '先輩プログラマー', text: 'そんなあああああ！！！！！！' },
    ],
    triggerEndingId: 'end1_surprised',
  };
}

/** 先輩エディタを未修正のまま閉じた時の会話。街の状態でEND2またはEND4を選ぶ。 */
function seniorUnfixedReactionDialogue(state: GameState): InteractionResult {
  if (isTownAllFixed(state)) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '綾人', text: '（……まあ、いっか）' },
        { speaker: '綾人', text: '（先輩自身のデバッグまでは頼まれてないし）' },
        { speaker: '先輩プログラマー', text: 'どうかした？' },
        { speaker: '綾人', text: 'いえ、なんでもないです' },
        { speaker: '綾人', text: 'それより、430件のエラーはどうするんですか？' },
        { speaker: '先輩プログラマー', text: 'まあ、一つずつ直していけばいいんじゃない？' },
        { speaker: '綾人', text: '430件を？' },
        { speaker: '先輩プログラマー', text: 'うん。そうだね。' },
        { speaker: '綾人', text: '……頑張ってくださいね' },
        {
          speaker: '先輩プログラマー',
          text: 'あ、そうだ。明日もデバッグお願いしていい？',
        },
        { speaker: '綾人', text: '嫌です' },
        { speaker: '先輩プログラマー', text: 'そっか' },
        {
          speaker: '綾人',
          text: '（即答で断ったのに、全然驚かないな）',
        },
        {
          speaker: '先輩プログラマー',
          text: 'じゃあ今日はありがとう、お疲れ様',
        },
        { speaker: '綾人', text: 'お疲れ様です……' },
        { speaker: '先輩プログラマー', text: 'あ、そういえば' },
        {
          speaker: '先輩プログラマー',
          text: '今回のコード整理で、結構プログラムがすっきりしたんだよね',
        },
        { speaker: '綾人', text: '……はい？' },
        {
          speaker: '先輩プログラマー',
          text: '他にも余計な記号がありそうだから、明日も整理してみようと思ってるんだ',
        },
        { speaker: '綾人', text: '…………' },
        { speaker: '綾人', text: '（…やっぱり直しておけばよかったかもしれない）' },
      ],
      triggerEndingId: 'end2_unfazed',
    };
  }

  return {
    sfx: 'talk',
    lines: [
      { speaker: '綾人', text: '（……まあ、いっか）' },
      { speaker: '綾人', text: '（先輩自身のデバッグまでは頼まれてないし）' },
      { speaker: '先輩プログラマー', text: 'どうかした？' },
      { speaker: '綾人', text: 'いえ、なんでもないです' },
      { speaker: '先輩プログラマー', text: 'そういえば、街の動作確認は終わった？' },
      { speaker: '綾人', text: 'いえ、まだ一部残ってます' },
      { speaker: '先輩プログラマー', text: 'そっか' },
      { speaker: '先輩プログラマー', text: 'じゃあ残りは明日やろうか' },
      { speaker: '綾人', text: 'え、エラー430件はどうするんですか？' },
      { speaker: '綾人', text: '住民たちも正常に動作してないんですよ？' },
      { speaker: '先輩プログラマー', text: 'うん' },
      { speaker: '綾人', text: '本当に大丈夫なんですか？' },
      { speaker: '先輩プログラマー', text: 'まあ、何とかなるでしょう' },
      { speaker: '綾人', text: '（この人、全然危機感がない……）' },
      {
        speaker: '先輩プログラマー',
        text: 'それにしても、最近住民のお悩みが増えてるんだよね',
      },
      { speaker: '綾人', text: 'そりゃそうですよ。エラー430件もあるんですから' },
      {
        speaker: '先輩プログラマー',
        text: 'でも、お悩み解決ゲームだから、お悩みは多い方がいいよね',
      },
      { speaker: '綾人', text: '……は？' },
      { speaker: '先輩プログラマー', text: 'そう考えると、昨日のコード整理は正解だったのかも' },
      { speaker: '綾人', text: '絶対に違いますよ？' },
      {
        speaker: '先輩プログラマー',
        text: '明日は君にエラー修正をまかせて、私はもう一回コード整理してみようかな',
      },
      { speaker: '綾人', text: 'お願いだからもう何もしないでください！！！！！！！！' },
    ],
    triggerEndingId: 'end4_unresolved',
  };
}

// 住宅街の分岐本体：固定後は平常会話になり、初回は魚の落下への反応も演出する。
function overreactResidentsDialogue(state: GameState): InteractionResult {
  if (state.overreactResidents.fixed) {
    if (state.overreactResidents.reactionSeen) {
      return {
        sfx: 'talk',
        lines: [
          { speaker: '住民1', text: '今日も空が青いですね！' },
          { speaker: '住民2', text: '水が透き通っていて綺麗ですね' },
          { speaker: '綾人', text: '（住民たちは落ち着いているようだ）' },
        ],
      };
    }

    return {
      sfx: 'talk',
      lines: [
        { speaker: '住民1', text: '今日も空が青いですね！' },
        { speaker: '住民2', text: '水が透き通っていて綺麗ですね' },
        { speaker: '綾人', text: '（よし、落ち着いたみたいだ）' },
        { speaker: 'シーン', text: '再び空から巨大な魚が降ってくる。' },
        { speaker: '住民たち', text: 'うわああああ！！なんで空から魚が！？' },
        { speaker: '綾人', text: 'うん、正常だ。' },
        { speaker: '綾人', text: '……いや、空から魚が降ってくること自体は正常なのか？' },
      ],
      effect: (s) => {
        s.overreactResidents.reactionSeen = true;
      },
    };
  }

  const { skyBlue, waterTransparent, groundExists, fishRaining } =
    state.overreactResidents.reactions;
  if (
    !state.overreactResidents.started &&
    skyBlue &&
    waterTransparent &&
    groundExists &&
    !fishRaining
  ) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '住民1', text: 'うわあああああ！！' },
        { speaker: '綾人', text: 'どうしました！？何かあったんですか！？' },
        { speaker: '住民1', text: '見てください！！空が青いんです！！！' },
        { speaker: '綾人', text: '…え？' },
        { speaker: '住民2', text: 'うわああああ！！水が透明だぞー！' },
        { speaker: '住民3', text: 'うわああああ！！今日も地面がある！！' },
        { speaker: '綾人', text: '（この人たち、当たり前のことに驚きすぎじゃないか…？）' },
        { speaker: 'シーン', text: '突然、空から巨大な魚が降ってくる。' },
        { speaker: '綾人', text: 'うわああああ！！' },
        { speaker: '住民たち', text: 'あ、魚ですね。' },
        { speaker: '綾人', text: 'そこは驚くところでしょ！？' },
        { speaker: '綾人', text: '（今までは驚くべき場面で驚かない人が多かったけど、この人は当たり前のことに驚いている）' },
        { speaker: '綾人', text: '（もしかして驚く条件そのものがおかしくなっているのか？）' },
      ],
      effect: (s) => {
        s.overreactResidents.started = true;
      },
    };
  }

  const allResidentsSurprised =
    skyBlue && waterTransparent && groundExists && fishRaining;
  const noResidentsSurprised =
    !skyBlue && !waterTransparent && !groundExists && !fishRaining;
  const reactionComment = allResidentsSurprised
    ? '全部に驚くようになっちゃったぞ……？'
    : noResidentsSurprised
      ? '今度は何にも驚かなくなってしまった……！'
      : 'まだ反応がおかしいところがあるな……';

  return {
    sfx: 'talk',
    lines: [
      {
        speaker: '住民1',
        text: skyBlue ? 'うわああああ！！空が青いんです！！！' : '今日も空が青いですね！',
      },
      {
        speaker: '住民2',
        text: waterTransparent
          ? 'うわああああ！！水が透明だぞー！'
          : '水が透き通っていて綺麗ですね',
      },
      {
        speaker: '住民3',
        text: groundExists
          ? 'うわああああ！！今日も地面がある！！'
          : '今日も地面がありますね。',
      },
      { speaker: 'シーン', text: '空から巨大な魚が降ってくる。' },
      {
        speaker: '住民たち',
        text: fishRaining
          ? 'うわああああ！！なんで空から魚が！？'
          : 'あ、魚ですね。',
      },
      { speaker: '綾人', text: reactionComment },
    ],
    effect: (s) => {
      s.overreactResidents.started = true;
    },
  };
}

// 宝石店の分岐本体：初回観察、修正後の再演、以降の通常会話を状態で切り替える。
function kindGuardDialogue(state: GameState): InteractionResult {
  if (state.kindGuard.fixed) {
    if (state.kindGuard.reactionSeen) {
      return {
        sfx: 'talk',
        lines: [
          { speaker: '警備員', text: 'これからはしっかりとお店を守っていきます！' },
          { speaker: '綾人', text: '（警備員の判定は正常になったようだ）' },
        ],
      };
    }

    return {
      sfx: 'talk',
      lines: [
        { speaker: '泥棒', text: 'また来ましたー' },
        { speaker: '泥棒', text: '次はこれもらっていきますね' },
        { speaker: '警備員', text: 'まてええええええ！泥棒！' },
        { speaker: '泥棒', text: 'ええっ！今までは何も言わなかったじゃないですか！！' },
        { speaker: '綾人', text: '残念ですが、その不具合は修正しました' },
        { speaker: '綾人', text: 'うまくいったかな' },
        { speaker: '一般客', text: 'こんにちはー' },
        { speaker: '警備員', text: 'いらっしゃいませ' },
        { speaker: '一般客', text: '…え？' },
        { speaker: '警備員', text: 'ごゆっくりご覧ください' },
        { speaker: '一般客', text: 'すごい！！このお店、買い物できるようになってる！！' },
        { speaker: '綾人', text: 'それが本来の用途だからね' },
        { speaker: '警備員', text: 'ありがとうございます！これでもう店主に怒られずに済みそうです！' },
        { speaker: '警備員', text: 'これからはしっかりとお店を守っていきます！' },
        { speaker: '綾人', text: 'じゃあ今まで何を守ってたんですか！' },
        { speaker: '警備員', text: '規則です' },
        { speaker: '綾人', text: '……。' },
      ],
      effect: (s) => {
        s.kindGuard.reactionSeen = true;
      },
    };
  }

  if (state.kindGuard.initialDialogueSeen) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '警備員', text: '私の働きぶりを見て、何がダメなのか教えていただけませんか？' },
        { speaker: '綾人', text: '（警備員のコードを確認しよう）' },
      ],
    };
  }

  return {
    sfx: 'talk',
    lines: [
      { speaker: '警備員', text: 'すみません、少し相談に乗っていただけませんか？' },
      { speaker: '綾人', text: 'どうしました？' },
      { speaker: '警備員', text: '私は毎日真面目に働いているのですが、最近店主から怒られてばかりなんです' },
      { speaker: '綾人', text: '何か心当たりはないんですか？' },
      { speaker: '警備員', text: 'ありません。昨日も10人ほど逮捕しました。' },
      { speaker: '綾人', text: 'この街そんなに治安が悪いんですか！？' },
      { speaker: '警備員', text: 'しかし、店主からは『お客さんが減るからやめてくれ』と言われまして…' },
      { speaker: '綾人', text: '………ん？' },
      { speaker: '警備員', text: 'ちょうど店内にお客様がいるので、私の働きぶりを見て、何がダメなのか教えていただけませんか？' },
      { speaker: '綾人', text: 'いいですよ' },
      { speaker: '泥棒', text: 'おっ、この宝石いいな' },
      { speaker: '泥棒', text: 'こっちの宝石もいただいていくか' },
      { speaker: '警備員', text: 'いつもご利用ありがとうございます' },
      { speaker: '警備員', text: 'お気を付けてお帰りください' },
      { speaker: '綾人', text: '……え？' },
      { speaker: '一般客', text: 'すみません、この宝石はいくらですか？' },
      { speaker: '警備員', text: '何者だ！ 逮捕する！！' },
      { speaker: '一般客', text: 'えっ！？ まだ値段を聞いただけですよ！？' },
      { speaker: '警備員', text: 'このように、日々真面目に仕事をしております' },
      { speaker: '綾人', text: '問題しかないですね' },
      { speaker: '綾人', text: '（どういう条件で逮捕する人を決めているんだ……？）' },
      { speaker: '綾人', text: '（警備員のコードを確認しよう）' },
    ],
    effect: (s) => {
      s.kindGuard.initialDialogueSeen = true;
    },
  };
}

// コンビニの分岐本体：初回の誤動作、修正後の会計成功、以降の通常会話を切り替える。
function convenienceStoreClerkDialogue(state: GameState): InteractionResult {
  if (state.convenienceStore.fixed) {
    if (state.convenienceStore.reactionSeen) {
      return {
        sfx: 'talk',
        lines: [
          { speaker: '店員', text: 'いらっしゃいませー。' },
          { speaker: '綾人', text: '（商品の受け渡しは正常になったようだ）' },
        ],
      };
    }

    return {
      sfx: 'talk',
      lines: [
        {
          speaker: '客',
          text: 'すみません、レジお願いします。',
          portraitId: 'konbini_kyaku',
        },
        { speaker: '店員', text: 'はい、150円になります。' },
        {
          speaker: '客',
          text: '150円、現金で。あ、レシート大丈夫です。',
          portraitId: 'konbini_kyaku',
        },
        { speaker: '店員', text: 'ありがとうございましたー' },
        { speaker: '店員', text: '……。' },
        { speaker: '店員', text: '…………。' },
        { speaker: '綾人', text: 'どうしました？' },
        { speaker: '店員', text: '売上が……' },
        { speaker: '店員', text: '売上が150円もあります！' },
        { speaker: '綾人', text: 'そんなに嬉しいですか！？' },
        { speaker: '店員', text: '開店以来、初めての売上です！' },
        { speaker: '綾人', text: '今までどうやって経営してたんですか！？' },
        { speaker: '店員', text: '気合いです！' },
        { speaker: '綾人', text: '……。' },
      ],
      effect: (currentState) => {
        currentState.convenienceStore.reactionSeen = true;
      },
    };
  }

  if (state.convenienceStore.initialDialogueSeen) {
    return {
      sfx: 'talk',
      lines: [
        { speaker: '店員', text: '商品の受け渡しを終了する条件、分かりましたか？' },
        { speaker: '綾人', text: '（コンビニのスクリプトを確認しよう）' },
      ],
    };
  }

  return {
    sfx: 'talk',
    lines: [
      { speaker: '店員', text: 'あの、すみません！ 少し相談に乗っていただけませんか？' },
      { speaker: '綾人', text: 'どうしました？' },
      { speaker: '店員', text: '開店以来、商品の売上が全く伸びないんです' },
      { speaker: '店員', text: 'それなのに、商品の在庫はどんどん減っていって……' },
      { speaker: '綾人', text: 'それはおかしいですね' },
      { speaker: '店員', text: '接客には自信があるんですけどねぇ……' },
      { speaker: '店員', text: 'よかったら、何が悪いのか見ていただけませんか？' },
      { speaker: '綾人', text: '分かりました' },
      { speaker: 'シーン', text: '主人公は店員の接客を観察する。' },
      {
        speaker: '客',
        text: 'すみません、レジお願いします',
        portraitId: 'konbini_kyaku',
      },
      { speaker: '店員', text: 'はい、150円になります' },
      {
        speaker: '客',
        text: '150円ね。支払いFUN payで',
        portraitId: 'konbini_kyaku',
      },
      { speaker: '店員', text: 'ありがとうございます。こちらどうぞー' },
      { speaker: '店員', text: 'こちらもどうぞ' },
      { speaker: '客', text: 'え？', portraitId: 'konbini_kyaku' },
      { speaker: '店員', text: 'これもどうぞ' },
      { speaker: '店員', text: 'あちらの商品もどうぞー' },
      {
        speaker: '客',
        text: 'いや、一つしか買ってないんですけど……',
        portraitId: 'konbini_kyaku',
      },
      { speaker: '店員', text: 'こちらも持って行ってください' },
      {
        speaker: '客',
        text: 'もう持てないです！！！',
        portraitId: 'konbini_kyaku',
      },
      { speaker: '綾人', text: '……今のお客さん、いくら払いました？' },
      { speaker: '店員', text: '150円です' },
      { speaker: '綾人', text: '何個渡しました？' },
      { speaker: '店員', text: '在庫にあった分、全部です' },
      { speaker: '綾人', text: 'そりゃ赤字になりますよ！！' },
      { speaker: '綾人', text: '（商品の受け渡しを終了する条件がおかしくなっているのか？）' },
    ],
    effect: (currentState) => {
      currentState.convenienceStore.initialDialogueSeen = true;
    },
  };
}

// 告白の分岐本体：未修正時は淡白な応答、修正後は驚きの表情差分を表示する。
function confessionDialogue(
  state: GameState,
  startedByWoman = false
): InteractionResult {
  if (state.confession.surprised) {
    if (state.confession.reactionSeen) {
      return {
        sfx: 'talk',
        lines: [
          { speaker: '告白する男性', text: 'あの時は話を聞いてくれてありがとうございました。' },
          { speaker: '告白される女性', text: '二人でゆっくり話してみることにしました。' },
        ],
      };
    }

    return {
      sfx: 'talk',
      lines: [
        {
          speaker: '告白される女性',
          text: 'えっ！？ちょっ、ちょっと待って！心の準備が…！！',
          portraitId: 'kokuhakugirl_reaction',
          portraitPos: 'right',
        },
        { speaker: '告白する男性', text: 'えっ！じゃあまだ可能性はある…ってこと！？' },
        {
          speaker: '告白される女性',
          text: 'そ、そういうわけじゃ…！！',
          portraitId: 'kokuhakugirl_reaction',
          portraitPos: 'right',
        },
        { speaker: '綾人', text: '（あとは二人に任せておこう）' },
        { speaker: '綾人', text: '（それにしてもまた驚くことに関する不具合か）' },
        { speaker: '綾人', text: '（これは偶然なのか？）' },
        { speaker: '綾人', text: '（もう少し他のイベントも確認しておこう）' },
      ],
      effect: (s) => {
        s.confession.reactionSeen = true;
      },
    };
  }

  return {
    sfx: 'talk',
    lines: [
      ...(startedByWoman
        ? [
            {
              speaker: '告白される女性',
              text: 'あの人、さっきから落ち着かない様子だけど…何かあったのかな？',
              portraitId: 'kokuhakugirl_normal',
              portraitPos: 'right' as const,
            },
          ]
        : [
            { speaker: '告白する男性', text: 'これから好きな人に告白するんです' },
            { speaker: '告白する男性', text: '勇気が出なくて…。見守っててもらえませんか？' },
            { speaker: '綾人', text: 'もちろんいいですよ！' },
          ]),
      { speaker: '告白する男性', text: 'いきなり呼び出してごめんね。' },
      {
        speaker: '告白される女性',
        text: 'いえ、暇だったので大丈夫です。',
        portraitId: 'kokuhakugirl_normal',
        portraitPos: 'right',
      },
      { speaker: '告白する男性', text: 'そのー…ずっと前から好きでした！付き合ってください！' },
      {
        speaker: '告白される女性',
        text: 'そうだったんですね。',
        portraitId: 'kokuhakugirl_normal',
        portraitPos: 'right',
      },
      { speaker: '告白する男性', text: '…えっと、突然でごめんね？' },
      {
        speaker: '告白される女性',
        text: '確かに突然ですね。',
        portraitId: 'kokuhakugirl_normal',
        portraitPos: 'right',
      },
      { speaker: '告白する男性', text: '僕はフラれたのか…' },
      { speaker: '綾人', text: '（俺もこういう経験あるけど、この反応は明らかにおかしい）' },
      { speaker: '綾人', text: '（さっきのサプライズパーティーと同じみたいだな）' },
      { speaker: '綾人', text: '（この女性のコードもどこかが変になっているのか？）' },
    ],
    effect: (s) => {
      s.confession.started = true;
    },
  };
}

type PartySpeaker = 'girl' | 'friend' | 'guest';

// パーティーの反応本体：少女の驚き状態で通常反応・成功時の台詞・祝賀演出を選ぶ。
function surprisePartyResponse(
  state: GameState,
  speaker: PartySpeaker
): InteractionResult {
  const { started, girlSurprised, celebrationSeen } = state.surpriseParty;

  if (started && girlSurprised && !celebrationSeen) {
    return surprisePartyCelebrationDialogue();
  }

  if (started && girlSurprised) {
    const happyLines = {
      girl: [
        {
          speaker: '少女',
          text: 'えへへ、みんなに祝ってもらえて本当にうれしい！',
          portraitId: 'party_girl_reaction',
        },
      ],
      friend: [
        {
          speaker: '友人',
          text: '少女もとても喜んでいました！サプライズ大成功ですね！',
        },
      ],
      guest: [
        {
          speaker: '友人B',
          text: '少女が喜んでくれてよかった！サプライズ大成功だね！',
        },
      ],
    } satisfies Record<PartySpeaker, InteractionResult['lines']>;
    return { sfx: 'talk', lines: happyLines[speaker] };
  }

  const calmLines = {
    girl: [
      {
        speaker: '少女',
        text: 'ありがとうございます。でも、全く予想していなかったけど驚かなかったな。',
        portraitId: 'party_girl_normal',
      },
    ],
    friend: [
      { speaker: '友人', text: 'えっと…びっくりした？' },
      { speaker: '少女', text: 'いいえ。全く予想してなかったけど。' },
      { speaker: '綾人', text: '（やっぱり驚いていないな……。）' },
    ],
    guest: [
      {
        speaker: '友人B',
        text: '予想していなかったみたいだけど、少女は驚いていないようだね。',
      },
    ],
  } satisfies Record<PartySpeaker, InteractionResult['lines']>;
  return { sfx: 'talk', lines: calmLines[speaker] };
}

function surprisePartyCelebrationDialogue(): InteractionResult {
  return {
    sfx: 'talk',
    lines: [
      {
        speaker: '少女',
        text: 'ええっ！！私のために準備してくれたの！？ありがとう！！',
        portraitId: 'party_girl_reaction',
      },
      { speaker: '友人', text: 'そうだよ！サプライズ大成功だね！' },
      { speaker: '友人', text: 'お兄さん！パーティーに参加してくれてありがとうございました！' },
      { speaker: '綾人', text: '（よし、これで正常に動作するようになったな）' },
      { speaker: '綾人', text: '（先輩は特に問題ないって言ってたけど…）' },
      { speaker: '綾人', text: '（他のイベントも確認しておいた方がよさそうだな）' },
      {
        speaker: '綾人',
        text: '（もう少し街を歩いて、他の住民にも話しかけてみよう）',
      },
    ],
    effect: (state) => {
      state.surpriseParty.celebrationSeen = true;
      state.surpriseParty.phase = 'completed';
    },
  };
}
