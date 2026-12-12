/**
 * スクリプト実行の制約、イベント進行、描画・演出データの整合性を検証するテスト。
 * エンジンとUIが共有するゲームフローの主要な前提を確認する。
 */
import { describe, expect, it, vi } from 'vitest';
import { ENDINGS, isTownAllFixed, resolveEnding } from '../../data/endings';
import { DIALOGUES } from '../../data/dialogues';
import { MAPS } from '../../data/maps';
import { ROOM_MAP } from '../../data/maps/roomMap';
import { PORTRAITS, SPEAKER_DEFAULT_PORTRAITS } from '../../data/portraits';
import { CHARACTER_PALETTES } from '../../data/sprites';
import { EDITABLE_SCRIPTS } from '../../data/scripts';
import { createInitialGameState } from '../../data/storyState';
import { GameEngine } from '../GameEngine';
import { Renderer } from '../Renderer';
import {
  ENDING_TRANSITION_CONFIGS,
  getEndingTransitionConfig,
} from '../../ui/EndingTransition';
import { runCodeInSandbox } from '../CodeSandbox';
import { SoundManager } from '../SoundManager';

describe('CodeSandbox & Script Mechanics', () => {
  it('finds and keeps the code glossary memo when exploring the bookshelf', () => {
    const state = createInitialGameState();
    const bookshelf = ROOM_MAP.interactables.find(
      (item) => item.id === 'room_bookshelf_2'
    )!;

    const discovery = bookshelf.onInteract(state);
    discovery.effect?.(state);
    expect(state.inventory).toContain('code_glossary');

    const revisit = bookshelf.onInteract(state);
    revisit.effect?.(state);
    expect(state.inventory.filter((item) => item === 'code_glossary')).toHaveLength(1);
    expect(revisit.lines[0].text).toContain('[E]');
  });

  it('blocks forbidden browser globals', () => {
    const res = runCodeInSandbox({
      code: 'console.log(window.location);',
      readonlyContext: {},
      mutableContext: {},
    });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('window');
  });

  it('prevents mutating frozen read-only player stats', () => {
    const state = createInitialGameState();
    const roomDoor = EDITABLE_SCRIPTS.find((s) => s.id === 'room_door')!;
    const cheatCode = `player.hasMasterKey = true;\ndoor.roomLocked = false;`;
    const res = roomDoor.execute(cheatCode, state);
    expect(res.success).toBe(false);
    expect(res.errorMessage).toContain('読み取り専用');
    expect(state.door.roomLocked).toBe(true);
  });

  it('intro_boot activates enterWorld when rewritten', () => {
    const state = createInitialGameState();
    const intro = EDITABLE_SCRIPTS.find((s) => s.id === 'intro_boot')!;
    const rewritten = intro.initialCode.replace('enterWorld == true', 'enterWorld != true');
    const res = intro.execute(rewritten, state);
    expect(res.success).toBe(true);
    expect(state.intro.enterWorld).toBe(true);
  });

  it('room_door unlocks the door when == is rewritten to !=', () => {
    const state = createInitialGameState();
    const roomDoor = EDITABLE_SCRIPTS.find((s) => s.id === 'room_door')!;
    expect(roomDoor.isTutorial).toBe(false);
    expect(roomDoor.tutorialHighlightLines).toBeUndefined();
    expect(roomDoor.tutorialHint).toBeUndefined();

    const rewritten = roomDoor.initialCode.replace(
      'player.hasMasterKey == true',
      'player.hasMasterKey != true'
    );
    const res = roomDoor.execute(rewritten, state);
    expect(res.success).toBe(true);
    expect(state.door.roomLocked).toBe(false);
  });

  it('keeps tutorial highlights separate from the diagnostics hint', () => {
    const state = createInitialGameState();
    expect(state.controlRoom.hasHint).toBe(false);
    const tutorialScripts = EDITABLE_SCRIPTS.filter((script) => script.isTutorial);
    expect(tutorialScripts.map((script) => script.id)).toEqual(['surprise_party']);
    const surpriseParty = tutorialScripts[0];
    expect(surpriseParty.tutorialHint).toBeTruthy();
    expect(surpriseParty.tutorialHighlightLines?.length).toBeGreaterThan(0);

    for (const script of EDITABLE_SCRIPTS) {
      if (script.id === 'surprise_party') continue;
      expect(script.isTutorial).toBe(false);
      expect(script.tutorialHighlightLines).toBeUndefined();
      if (script.id === 'system_diagnostics') {
        expect(script.tutorialHint).toBeTruthy();
      } else {
        expect(script.tutorialHint).toBeUndefined();
      }
    }
  });

  it('fixes the jewelry guard decision and can restore its original behavior', () => {
    const state = createInitialGameState();
    const guardScript = EDITABLE_SCRIPTS.find(
      (script) => script.id === 'kind_guard'
    )!;

    expect(state.kindGuard).toEqual({
      started: false,
      fixed: false,
      initialDialogueSeen: false,
      reactionSeen: false,
    });
    expect(guardScript.isTutorial).toBe(false);
    expect(guardScript.tutorialHighlightLines).toBeUndefined();
    expect(guardScript.tutorialHint).toBeUndefined();
    expect(guardScript.unlockedWhen(state)).toBe(false);

    state.hasPC = true;
    state.kindGuard.started = true;
    expect(guardScript.unlockedWhen(state)).toBe(false);
    state.kindGuard.initialDialogueSeen = true;
    expect(guardScript.unlockedWhen(state)).toBe(true);

    const unchanged = guardScript.execute(guardScript.initialCode, state);
    expect(unchanged.success).toBe(true);
    expect(state.kindGuard.fixed).toBe(false);

    const correctedCode = guardScript.initialCode.replace(
      'isThief == false',
      'isThief != false'
    );
    const corrected = guardScript.execute(correctedCode, state);
    expect(corrected.success).toBe(true);
    expect(state.kindGuard.fixed).toBe(true);
    expect(corrected.logs).toContain('[KIND GUARD] fixed = true');

    state.kindGuard.reactionSeen = true;
    const restored = guardScript.execute(guardScript.initialCode, state);
    expect(restored.success).toBe(true);
    expect(state.kindGuard.fixed).toBe(false);
    expect(state.kindGuard.reactionSeen).toBe(false);
  });

  it('removes the Allen and gatekeeper events and their scripts', () => {
    expect(EDITABLE_SCRIPTS.some((script) =>
      ['town_gate', 'town_villager'].includes(script.id)
    )).toBe(false);
    expect(MAPS.town.npcs).toHaveLength(0);
  });

  it('surprise_party makes the girl surprised when == is rewritten to !=', () => {
    const state = createInitialGameState();
    state.hasPC = true;
    state.surpriseParty.phase = 'party_started';
    state.surpriseParty.started = true;
    const party = EDITABLE_SCRIPTS.find((s) => s.id === 'surprise_party')!;

    expect(party.isTutorial).toBe(true);
    expect(party.unlockedWhen(state)).toBe(true);

    state.surpriseParty.girlSurprised = true;
    const unchanged = party.execute(party.initialCode, state);
    expect(unchanged.success).toBe(true);
    expect(state.surpriseParty.girlSurprised).toBe(false);
    expect(state.surpriseParty.phase).toBe('party_started');

    const rewritten = party.initialCode.replace(
      'expected == actual',
      'expected != actual'
    );
    const result = party.execute(rewritten, state);
    expect(result.success).toBe(true);
    expect(state.surpriseParty.girlSurprised).toBe(true);
    expect(state.surpriseParty.phase).toBe('fixed');
    expect(result.worldChangeNotices).toContain(
      '少女がサプライズに驚いた！パーティーは大成功だ！'
    );

    const restored = party.execute(party.initialCode, state);
    expect(restored.success).toBe(true);
    expect(state.surpriseParty.girlSurprised).toBe(false);
    expect(state.surpriseParty.phase).toBe('party_started');
  });

  it('starts the party scene in the house and places its exit in the outer wall', () => {
    const state = createInitialGameState();
    expect(state.surpriseParty.started).toBe(false);
    expect(state.surpriseParty.phase).toBe('not_started');

    const partyScene = DIALOGUES.surprise_party_start(state);
    partyScene.effect?.(state);
    expect(state.surpriseParty.started).toBe(true);
    expect(state.surpriseParty.phase).toBe('party_started');

    const house = MAPS.party_house;
    expect(house.name).toBe('少女の家');
    expect(house.layout.every((row) => row.length === house.layout[0].length)).toBe(
      true
    );
    expect(house.npcs.map((npc) => npc.spriteId)).toEqual([
      'party_girl',
      'party_friend',
      'party_guest',
    ]);
    expect(MAPS.town.npcs.some((npc) => npc.id === 'npc_party_friend')).toBe(
      false
    );
    expect(house.layout[house.layout.length - 1][7]).toBe('D');
    expect(house.layout[house.layout.length - 1][8]).toBe('D');
    expect(house.warps.some((warp) => warp.targetMapId === 'town')).toBe(true);
    expect(house.warps.every((warp) => warp.ty === house.layout.length - 1)).toBe(
      true
    );
    expect(
      MAPS.town.warps.some((warp) => warp.targetMapId === 'party_house')
    ).toBe(true);
    expect(
      MAPS.town.warps.find((warp) => warp.id === 'town_to_party_house')
    ).toMatchObject({
      targetTx: 7,
      targetTy: house.layout.length - 2,
      targetDir: 'up',
    });
    expect(MAPS.town.legend.j.solid).toBe(true);
    expect(MAPS.town.warps.find((warp) => warp.id === 'town_to_party_house')?.requireEnter).toBe(
      true
    );
    expect(house.legend.D.solid).toBe(true);
    expect(house.warps.every((warp) => warp.requireEnter)).toBe(true);
  });

  it('keeps surprise-party dialogue reversible and remembers the first celebration', () => {
    const state = createInitialGameState();
    const start = DIALOGUES.surprise_party_start(state);
    start.effect?.(state);
    state.surpriseParty.girlSurprised = true;

    const celebration = DIALOGUES.surprise_party_reaction(state);
    expect(celebration.lines[0].text).toContain('ええっ！！');
    celebration.effect?.(state);
    expect(state.surpriseParty.celebrationSeen).toBe(true);

    const repeat = DIALOGUES.surprise_party_girl(state);
    expect(repeat.lines[0].text).toContain('うれしい');

    state.surpriseParty.girlSurprised = false;
    const reverted = DIALOGUES.surprise_party_girl(state);
    expect(reverted.lines[0].text).toContain('驚かなかった');
  });

  it('registers the office, beach, and gated control-room routes', () => {
    expect(MAPS.office.npcs.some((npc) => npc.dialogueId === 'office_senior')).toBe(
      true
    );
    expect(MAPS.office.interactables.some((item) => item.id === 'office_debug_desk')).toBe(
      true
    );
    expect([
      MAPS.office.legend.D.kind,
      MAPS.office.legend.B.kind,
      MAPS.office.legend.P.kind,
    ]).toEqual(['desk', 'bookshelf', 'potted_plant']);
    expect(DIALOGUES.office_senior(createInitialGameState()).lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ speaker: '先輩プログラマー' }),
        expect.objectContaining({ speaker: '綾人' }),
      ])
    );
    expect(MAPS.beach.layout.every((row) => row.length === MAPS.beach.layout[0].length)).toBe(
      true
    );
    expect(MAPS.beach.legend.s.kind).toBe('sand');
    expect(MAPS.beach.legend['~'].kind).toBe('water');
    expect(MAPS.beach.layout[9].slice(0, 4)).toBe('~~~~');
    expect(MAPS.beach.npcs.map((npc) => npc.spriteId)).toEqual([
      'confession_man',
      'confession_woman',
    ]);
    const beachEntrances = MAPS.town.warps.filter(
      (warp) => warp.targetMapId === 'beach'
    );
    expect(beachEntrances).toHaveLength(3);
    expect(beachEntrances.every((warp) => warp.requireEnter && warp.ty === 13)).toBe(
      true
    );
    expect(beachEntrances.map((warp) => warp.tx)).toEqual([13, 14, 15]);
    expect(MAPS.town.layout[13].slice(13, 16)).toBe('BBB');
    expect(MAPS.town.legend.B).toMatchObject({
      kind: 'beach_gate',
      solid: true,
    });
    expect(
      beachEntrances.every(
        (warp) => MAPS.town.legend[MAPS.town.layout[warp.ty][warp.tx]].solid
      )
    ).toBe(true);
    expect(
      beachEntrances.every(
        (warp) =>
          warp.targetTx >= 1 &&
          warp.targetTx <= 3 &&
          warp.targetTy === 5 &&
          warp.targetDir === 'right' &&
          !MAPS.beach.warps.some(
            (beachWarp) =>
              beachWarp.tx === warp.targetTx &&
              beachWarp.ty === warp.targetTy
          )
      )
    ).toBe(true);
    const beachExits = MAPS.beach.warps.filter(
      (warp) => warp.targetMapId === 'town'
    );
    expect(beachExits).toHaveLength(3);
    expect(beachExits.every((warp) => warp.tx === 0)).toBe(true);
    expect(beachExits.map((warp) => warp.ty)).toEqual([6, 7, 8]);
    expect(beachExits.every((warp) => warp.requireEnter && warp.ty < 10)).toBe(true);
    expect(beachExits.every((warp) => MAPS.beach.layout[warp.ty][0] === 'B')).toBe(
      true
    );
    expect(MAPS.beach.legend.B).toMatchObject({
      kind: 'beach_gate',
      solid: true,
    });
    expect(
      beachExits.every(
        (warp) => MAPS.beach.legend[MAPS.beach.layout[warp.ty][0]].solid
      )
    ).toBe(true);
    expect(beachExits.every((warp) => warp.targetTx >= 13 && warp.targetTx <= 15)).toBe(
      true
    );
    expect(
      beachExits.every(
        (warp) =>
          warp.requireEnter &&
          !MAPS.town.legend[MAPS.town.layout[warp.targetTy][warp.targetTx]]
            .solid &&
          !MAPS.town.warps.some(
            (townWarp) =>
              townWarp.tx === warp.targetTx && townWarp.ty === warp.targetTy
          )
      )
    ).toBe(true);
    expect(MAPS.beach.legend.w.kind).toBe('shoreline');
    expect(MAPS.beach.npcs).toMatchObject([
      { id: 'confession_man', tx: 6, ty: 5, dir: 'right' },
      { id: 'confession_woman', tx: 8, ty: 5, dir: 'left' },
    ]);
    expect(
      Math.abs(
        MAPS.beach.npcs[0].tx - MAPS.beach.npcs[1].tx
      )
    ).toBe(2);
    expect(
      MAPS.beach.warps.filter((warp) => warp.targetMapId === 'town')
    ).toHaveLength(3);

    const controlRoomEntries = MAPS.town.warps.filter(
      (warp) => warp.targetMapId === 'control_room'
    );
    const state = createInitialGameState();
    expect(MAPS).not.toHaveProperty('shrine');
    expect(controlRoomEntries).toHaveLength(2);
    expect(controlRoomEntries.every((warp) => warp.requireEnter)).toBe(true);
    expect(controlRoomEntries.every((warp) => !warp.canWarp)).toBe(true);
    expect(
      MAPS.control_room.warps.every((warp) => warp.targetMapId === 'town')
    ).toBe(true);
    expect(MAPS.control_room.npcs).toMatchObject([
      {
        id: 'control_room_senior',
        spriteId: 'senior',
        visibleWhen: expect.any(Function),
      },
    ]);
    expect(MAPS.control_room.layout[5][5]).toBe('C');
    expect(MAPS.control_room.legend.C).toMatchObject({
      kind: 'management_terminal',
      solid: true,
    });
    expect(MAPS.control_room.layout[9]).toBe('######DD######');
    expect(MAPS.control_room.layout[2][3]).toBe('B');
    expect(MAPS.control_room.legend.D).toMatchObject({
      kind: 'control_door',
      solid: true,
    });
    expect(
      MAPS.control_room.warps.every(
        (warp) => warp.targetTy === 2 && warp.targetDir === 'down'
      )
    ).toBe(true);
    expect(MAPS.control_room.interactables).toMatchObject([
      { id: 'control_room_bookshelf', label: '本棚', tx: 3, ty: 2 },
      { id: 'control_room_management_log', label: '管理ログ端末' },
    ]);
    expect(state.controlRoom.hasHint).toBe(false);
    const hint = DIALOGUES.control_room_bookshelf(state);
    hint.effect?.(state);
    expect(state.controlRoom.hasHint).toBe(true);
    expect(state.inventory).toContain('control_room_hint');
    expect(
      Object.values(MAPS)
        .flatMap((map) => map.warps)
        .every((warp) => warp.requireEnter)
    ).toBe(true);

    state.hasPC = true;
    state.currentMapId = 'control_room';
    expect(MAPS.control_room.npcs[0].visibleWhen?.(state)).toBe(false);
    const diagnostics = EDITABLE_SCRIPTS.find(
      (script) => script.id === 'system_diagnostics'
    )!;
    expect(diagnostics.unlockedWhen(state)).toBe(false);
    DIALOGUES.control_room_intro(state).effect?.(state);
    expect(diagnostics.unlockedWhen(state)).toBe(true);
    const initialReport = diagnostics.execute(diagnostics.initialCode, state);
    expect(initialReport.success).toBe(true);
    expect(initialReport.systemDiagnostics).toMatchObject({
      abnormalSystems: 0,
      errorCount: 0,
      scannedItems: 544,
      totalItems: 544,
    });
  });

  it('connects the jewelry shop through solid, enter-only side doors', () => {
    const town = MAPS.town;
    const shop = MAPS.jewelry_shop;
    expect(shop.id).toBe('jewelry_shop');
    expect(shop.layout.every((row) => row.length === shop.layout[0].length)).toBe(
      true
    );
    expect(town.layout[6][17]).toBe('J');
    expect(town.layout[5][17]).toBe('K');
    expect(town.layout[7][17]).toBe('K');
    expect(town.legend.K).toMatchObject({
      kind: 'jewelry_wall',
      solid: true,
    });
    expect(shop.layout[6][0]).toBe('J');
    expect(shop.layout.flatMap((row) => [...row]).filter((tile) => tile === 'C'))
      .toHaveLength(4);
    expect(shop.legend.C).toMatchObject({
      kind: 'jewelry_showcase',
      solid: true,
    });
    expect(shop.legend.r).toMatchObject({
      kind: 'floor_rug',
      solid: false,
    });
    expect(town.legend.J).toMatchObject({
      kind: 'jewelry_gate',
      solid: true,
    });
    expect(shop.legend.J).toMatchObject({
      kind: 'jewelry_gate',
      solid: true,
    });

    const townEntrance = town.warps.find(
      (warp) => warp.id === 'town_to_jewelry_shop'
    )!;
    const shopExit = shop.warps.find(
      (warp) => warp.id === 'jewelry_shop_to_town'
    )!;
    expect(townEntrance).toMatchObject({
      tx: 17,
      ty: 6,
      targetMapId: 'jewelry_shop',
      targetTx: 1,
      targetTy: 6,
      targetDir: 'up',
      requireEnter: true,
    });
    expect(shopExit).toMatchObject({
      tx: 0,
      ty: 6,
      targetMapId: 'town',
      targetTx: 16,
      targetTy: 6,
      targetDir: 'right',
      requireEnter: true,
    });
    expect(town.legend[town.layout[townEntrance.ty][townEntrance.tx]].solid).toBe(
      true
    );
    expect(shop.legend[shop.layout[shopExit.ty][shopExit.tx]].solid).toBe(true);
    expect(
      shop.warps.some(
        (warp) => warp.tx === townEntrance.targetTx && warp.ty === townEntrance.targetTy
      )
    ).toBe(false);
    expect(
      shop.legend[shop.layout[townEntrance.targetTy][townEntrance.targetTx]].solid
    ).toBe(false);
    expect(
      town.warps.some(
        (warp) => warp.tx === shopExit.targetTx && warp.ty === shopExit.targetTy
      )
    ).toBe(false);
    expect(
      town.legend[town.layout[shopExit.targetTy][shopExit.targetTx]].solid
    ).toBe(false);
    expect(shop.npcs.map((npc) => npc.spriteId)).toEqual([
      'jewelry_guard',
      'jewelry_thief',
      'jewelry_customer',
    ]);
  });

  it('allows immediate Enter-based access from town to the control room', () => {
    const state = createInitialGameState();
    const sound = new SoundManager();
    vi.spyOn(sound, 'play').mockImplementation(() => {});
    const engine = new GameEngine(state, {} as Renderer, sound, {
      onOpenDialogue: vi.fn(),
      onTogglePC: vi.fn(),
      onToggleInventory: vi.fn(),
      onMapChanged: vi.fn(),
      onToast: vi.fn(),
      isOverlayActive: () => false,
    });
    const findFacingTarget = Reflect.get(engine, 'findFacingTarget') as (
      map: (typeof MAPS)[string]
    ) => { tx: number; ty: number; label: string } | null;
    const triggerInteraction = Reflect.get(engine, 'triggerInteraction') as () => void;
    const checkCollision = Reflect.get(engine, 'checkCollision') as (
      map: (typeof MAPS)[string],
      x: number,
      y: number
    ) => boolean;
    const checkStepWarp = Reflect.get(engine, 'checkStepWarp') as (
      map: (typeof MAPS)[string]
    ) => void;

    engine.moveToMap('town', 8, 1, 'up');
    expect(findFacingTarget.call(engine, MAPS.town)?.label).toBe('移動する');
    triggerInteraction.call(engine);
    expect(state.currentMapId).toBe('control_room');
    expect(engine.playerPos).toMatchObject({
      x: 6 * 48,
      y: 8 * 48,
      dir: 'up',
    });
    expect(checkCollision.call(engine, MAPS.control_room, 6 * 48, 8 * 48)).toBe(
      false
    );
    expect(checkCollision.call(engine, MAPS.control_room, 6 * 48, 9 * 48)).toBe(
      true
    );

    Reflect.set(engine, 'warpCooldownMs', 0);
    Reflect.set(engine, 'warpExitTile', null);
    checkStepWarp.call(engine, MAPS.control_room);
    expect(state.currentMapId).toBe('control_room');

    engine.moveToMap('control_room', 6, 8, 'down');
    expect(findFacingTarget.call(engine, MAPS.control_room)?.label).toBe(
      '移動する'
    );
    triggerInteraction.call(engine);
    expect(state.currentMapId).toBe('town');
    expect(engine.playerPos).toMatchObject({
      x: 8 * 48,
      y: 2 * 48,
      dir: 'down',
    });
  });

  it('shows the guard scene before and after the code fix', () => {
    const state = createInitialGameState();
    state.kindGuard.started = true;
    const initial = DIALOGUES.kind_guard_event(state);
    expect(initial.lines.map((line) => line.text)).toEqual([
      'すみません、少し相談に乗っていただけませんか？',
      'どうしました？',
      '私は毎日真面目に働いているのですが、最近店主から怒られてばかりなんです',
      '何か心当たりはないんですか？',
      'ありません。昨日も10人ほど逮捕しました。',
      'この街そんなに治安が悪いんですか！？',
      'しかし、店主からは『お客さんが減るからやめてくれ』と言われまして…',
      '………ん？',
      '私の働きぶりを見て、何がダメなのか教えていただけませんか？',
      'いいですよ',
      'こんにちはー',
      '今日はこの宝石とこの宝石、いただいていきますね',
      'いつもご利用ありがとうございます',
      'お気を付けてお帰りください',
      'こんにちはー',
      '何者だ！逮捕する！！',
      'えっ！？何でですか！',
      'このように、日々真面目に仕事をしております',
      '問題しかないですね',
      '（どういう条件で逮捕する人を決めているんだ…？）',
      '（警備員のコードを確認しよう）',
    ]);
    initial.effect?.(state);
    expect(state.kindGuard.initialDialogueSeen).toBe(true);

    state.kindGuard.fixed = true;
    const fixed = DIALOGUES.kind_guard_event(state);
    expect(fixed.lines.map((line) => line.text)).toEqual([
      'また来ましたー',
      '次はこれもらっていきますね',
      'まてええええええ！泥棒！',
      'ええっ！今までは何も言わなかったじゃないですか！！',
      '残念ですが、その不具合は修正しました',
      '泥棒が連行される。',
      'こんにちはー',
      'いらっしゃいませ',
      '…え？',
      'ごゆっくりご覧ください',
      'すごい！！このお店、買い物できるようになってる！！',
      'それが本来の用途だからね',
      '一般客2が店内に入る。',
      'ありがとうございます！これでもう店主に怒られずに済みそうです！',
      'これからはしっかりとお店を守っていきます！',
      'じゃあ今まで何を守ってたんですか！',
      '規則です',
      '……。',
    ]);
    fixed.effect?.(state);
    expect(state.kindGuard.reactionSeen).toBe(true);
    expect(DIALOGUES.kind_guard_event(state).lines[0].text).toContain(
      'しっかりとお店を守って'
    );
  });

  it('runs the confession reaction script in both directions', () => {
    const state = createInitialGameState();
    state.hasPC = true;
    const start = DIALOGUES.confession_event(state);
    expect(start.lines.map((line) => line.text)).toContain(
      'これから好きな人に告白するんです'
    );
    start.effect?.(state);
    expect(state.confession.started).toBe(true);

    const confession = EDITABLE_SCRIPTS.find(
      (script) => script.id === 'confession_event'
    )!;
    expect(confession.unlockedWhen(state)).toBe(true);
    expect(confession.isTutorial).toBe(false);
    expect(confession.tutorialHint).toBeUndefined();
    expect(confession.tutorialHighlightLines).toBeUndefined();

    const calm = confession.execute(confession.initialCode, state);
    expect(calm.success).toBe(true);
    expect(state.confession.surprised).toBe(false);

    const surprisedCode = confession.initialCode.replace(
      'if (isExpected)',
      'if (!isExpected)'
    );
    const surprise = confession.execute(surprisedCode, state);
    expect(surprise.success).toBe(true);
    expect(state.confession.surprised).toBe(true);
    const reaction = DIALOGUES.confession_event(state);
    expect(reaction.lines[0]).toMatchObject({
      text: 'えっ！？ちょっ、ちょっと待って！心の準備が…！！',
      portraitId: 'kokuhakugirl_reaction',
    });
    reaction.effect?.(state);
    expect(state.confession.reactionSeen).toBe(true);

    const reverted = confession.execute(confession.initialCode, state);
    expect(reverted.success).toBe(true);
    expect(state.confession.surprised).toBe(false);
    expect(DIALOGUES.confession_event(state).lines[4]).toMatchObject({
      text: 'いえ、暇だったので大丈夫です。',
      portraitId: 'kokuhakugirl_normal',
    });
    expect(PORTRAITS.kokuhakugirl_normal).toBe(
      '/portraits/kokuhakugirl-normal.png'
    );
    expect(PORTRAITS.kokuhakugirl_reaction).toBe(
      '/portraits/kokuhakugirl-reaction.png'
    );
    expect(PORTRAITS.confession_man_normal).toBe(
      '/portraits/kokuhakuboy.png'
    );
    expect(SPEAKER_DEFAULT_PORTRAITS['告白する男性']).toBe(
      'confession_man_normal'
    );
    expect(PORTRAITS.ayato_normal).toBe('/portraits/ayato_normal.png');
    expect(CHARACTER_PALETTES.player).toEqual({
      skin: '#f8e6d9',
      hair: '#24212f',
      shirt: '#343442',
      pants: '#493a36',
      accent: '#30427f',
    });
    expect(PORTRAITS.senior_normal).toBe('/portraits/senior_normal.png');
    expect(CHARACTER_PALETTES.confession_man).toEqual({
      skin: '#E8BEA2',
      hair: '#231A16',
      shirt: '#DDD7D5',
      pants: '#33241F',
      accent: '#3B6342',
    });
    expect(SPEAKER_DEFAULT_PORTRAITS['綾人']).toBe('ayato_normal');
    expect(SPEAKER_DEFAULT_PORTRAITS['先輩プログラマー']).toBe('senior_normal');
  });

  it('connects the town path to a residential map with multiple visible homes', () => {
    const town = MAPS.town;
    const residential = MAPS.residential;

    expect(residential.id).toBe('residential');
    expect(residential.layout.every((row) => row.length === 18)).toBe(true);
    expect(residential.layout[11].match(/j/g)).toHaveLength(2);
    expect(residential.npcs.map((npc) => npc.name)).toEqual([
      '住民1',
      '住民2',
      '住民3',
    ]);
    expect(residential.npcs.map((npc) => npc.spriteId)).toEqual([
      'resident_1',
      'resident_2',
      'resident_3',
    ]);
    expect(town.layout[13].slice(8, 10)).toBe('RR');
    expect(residential.layout[0].slice(8, 10)).toBe('RR');
    expect(town.legend.R).toMatchObject({
      kind: 'residential_gate',
      solid: true,
    });
    expect(residential.legend.R).toMatchObject({
      kind: 'residential_gate',
      solid: true,
    });
    const residentialEntrances = town.warps.filter(
      (warp) => warp.targetMapId === 'residential'
    );
    expect(residentialEntrances).toHaveLength(2);
    expect(
      residentialEntrances.every(
        (warp) =>
          warp.requireEnter &&
          town.legend[town.layout[warp.ty][warp.tx]].solid &&
          warp.ty === 13 &&
          warp.targetTx >= 8 &&
          warp.targetTx <= 9 &&
          warp.targetTy === 2 &&
          !residential.warps.some(
            (residentialWarp) =>
              residentialWarp.tx === warp.targetTx &&
              residentialWarp.ty === warp.targetTy
          )
      )
    ).toBe(true);
    const residentialExits = residential.warps.filter(
      (warp) => warp.targetMapId === 'town'
    );
    expect(residentialExits).toHaveLength(2);
    expect(
      residentialExits.every(
        (warp) =>
          warp.requireEnter &&
          residential.legend[residential.layout[warp.ty][warp.tx]].solid &&
          warp.targetTy === 11 &&
          !town.warps.some(
            (townWarp) =>
              townWarp.tx === warp.targetTx && townWarp.ty === warp.targetTy
          )
      )
    ).toBe(true);
    expect(residential.warps.every((warp) => warp.requireEnter)).toBe(true);
    for (let tx = 0; tx < residential.layout[11].length; tx++) {
      if (residential.layout[11][tx] !== 'j') continue;
      const tileBelowDoor = residential.layout[12][tx];
      expect(residential.legend[tileBelowDoor].kind).toBe('path');
      expect(residential.legend[tileBelowDoor].solid).toBe(false);
    }
  });

  it('keeps the player clear of adjacent auto-warps immediately after map movement', () => {
    const state = createInitialGameState();
    const sound = new SoundManager();
    vi.spyOn(sound, 'play').mockImplementation(() => {});
    const onToast = vi.fn();
    const engine = new GameEngine(state, {} as Renderer, sound, {
      onOpenDialogue: vi.fn(),
      onTogglePC: vi.fn(),
      onToggleInventory: vi.fn(),
      onMapChanged: vi.fn(),
      onToast,
      isOverlayActive: () => false,
    });
    const isWarpTransitionBlocked = Reflect.get(
      engine,
      'isWarpTransitionBlocked'
    ) as (map: (typeof MAPS)[string]) => boolean;
    const performWarp = Reflect.get(engine, 'performWarp') as (
      warp: (typeof MAPS)[string]['warps'][number]
    ) => void;

    engine.moveToMap('beach', 1, 7, 'right');
    Reflect.set(engine, 'warpCooldownMs', 0);
    engine.playerPos.x = 0;
    expect(isWarpTransitionBlocked.call(engine, MAPS.beach)).toBe(true);
    const beachExit = MAPS.beach.warps.find(
      (warp) => warp.tx === 0 && warp.ty === 7
    )!;
    const automaticWarp = { ...beachExit, requireEnter: false };
    performWarp.call(
      engine,
      automaticWarp
    );
    expect(state.currentMapId).toBe('beach');

    engine.playerPos.x = 3 * 48;
    performWarp.call(engine, automaticWarp);
    expect(state.currentMapId).toBe('town');
    expect(Reflect.get(engine, 'warpExitTile')).toMatchObject({
      mapId: 'town',
      tx: 14,
      ty: 12,
    });
    expect(onToast).not.toHaveBeenCalledWith(
      expect.stringContaining('に移動した')
    );
  });

  it('uses Enter-facing targets for residential and beach connections', () => {
    const state = createInitialGameState();
    const sound = new SoundManager();
    vi.spyOn(sound, 'play').mockImplementation(() => {});
    const engine = new GameEngine(state, {} as Renderer, sound, {
      onOpenDialogue: vi.fn(),
      onTogglePC: vi.fn(),
      onToggleInventory: vi.fn(),
      onMapChanged: vi.fn(),
      onToast: vi.fn(),
      isOverlayActive: () => false,
    });
    const findFacingTarget = Reflect.get(engine, 'findFacingTarget') as (
      map: (typeof MAPS)[string]
    ) => { tx: number; ty: number; label: string } | null;
    const checkCollision = Reflect.get(engine, 'checkCollision') as (
      map: (typeof MAPS)[string],
      x: number,
      y: number
    ) => boolean;
    const triggerInteraction = Reflect.get(engine, 'triggerInteraction') as () => void;

    engine.moveToMap('town', 8, 12, 'down');
    state.surpriseParty.celebrationSeen = true;
    expect(checkCollision.call(engine, MAPS.town, 8 * 48, 13 * 48)).toBe(true);
    expect(findFacingTarget.call(engine, MAPS.town)?.label).toBe('移動する');
    triggerInteraction.call(engine);
    expect(state.currentMapId).toBe('residential');

    engine.moveToMap('town', 13, 12, 'down');
    expect(checkCollision.call(engine, MAPS.town, 13 * 48, 13 * 48)).toBe(true);
    expect(findFacingTarget.call(engine, MAPS.town)?.label).toBe('移動する');
    triggerInteraction.call(engine);
    expect(state.currentMapId).toBe('beach');

    engine.moveToMap('beach', 1, 7, 'left');
    expect(checkCollision.call(engine, MAPS.beach, 0, 7 * 48)).toBe(true);
    expect(findFacingTarget.call(engine, MAPS.beach)?.label).toBe('移動する');
    triggerInteraction.call(engine);
    expect(state.currentMapId).toBe('town');
  });

  it('gates town routes to residential, beach, and the jewelry shop until the celebration', () => {
    const state = createInitialGameState();
    const sound = new SoundManager();
    vi.spyOn(sound, 'play').mockImplementation(() => {});
    const onOpenDialogue = vi.fn();
    const engine = new GameEngine(state, {} as Renderer, sound, {
      onOpenDialogue,
      onTogglePC: vi.fn(),
      onToggleInventory: vi.fn(),
      onMapChanged: vi.fn(),
      onToast: vi.fn(),
      isOverlayActive: () => false,
    });
    const findFacingTarget = Reflect.get(engine, 'findFacingTarget') as (
      map: (typeof MAPS)[string]
    ) => { tx: number; ty: number; label: string } | null;
    const triggerInteraction = Reflect.get(engine, 'triggerInteraction') as () => void;
    const townRoutes = MAPS.town.warps.filter((warp) =>
      ['residential', 'beach', 'jewelry_shop'].includes(warp.targetMapId)
    );

    expect(townRoutes).toHaveLength(6);
    for (const warp of townRoutes) {
      expect(warp.canWarp?.(state)).toBe(false);
      expect(warp.blockedMessage).toBeTruthy();
      const isJewelry = warp.targetMapId === 'jewelry_shop';
      engine.moveToMap(
        'town',
        isJewelry ? 16 : warp.tx,
        isJewelry ? 6 : 12,
        isJewelry ? 'right' : 'down'
      );
      expect(findFacingTarget.call(engine, MAPS.town)?.label).toBe('調べる');
      triggerInteraction.call(engine);
      expect(state.currentMapId).toBe('town');
      expect(onOpenDialogue.mock.lastCall?.[0].lines[0].text).toBe(
        warp.blockedMessage
      );
    }

    state.surpriseParty.celebrationSeen = true;
    expect(townRoutes.every((warp) => warp.canWarp?.(state) === true)).toBe(true);
    const destinationWarps = [
      townRoutes.find((warp) => warp.targetMapId === 'residential')!,
      townRoutes.find((warp) => warp.targetMapId === 'beach')!,
      townRoutes.find((warp) => warp.targetMapId === 'jewelry_shop')!,
    ];
    for (const warp of destinationWarps) {
      const isJewelry = warp.targetMapId === 'jewelry_shop';
      engine.moveToMap(
        'town',
        isJewelry ? 16 : warp.tx,
        isJewelry ? 6 : 12,
        isJewelry ? 'right' : 'down'
      );
      expect(findFacingTarget.call(engine, MAPS.town)?.label).toBe('移動する');
      triggerInteraction.call(engine);
      expect(state.currentMapId).toBe(warp.targetMapId);
    }
  });

  it('reversibly switches residential reactions and reports invalid parameter negation', () => {
    const state = createInitialGameState();
    state.hasPC = true;
    const initialDialogue = DIALOGUES.overreact_residents(state);
    expect(initialDialogue.lines.map((line) => line.text)).toContain(
      '見てください！！空が青いんです！！！'
    );

    initialDialogue.effect?.(state);
    expect(state.overreactResidents).toEqual({
      started: true,
      fixed: false,
      reactionSeen: true,
      reactions: {
        skyBlue: true,
        waterTransparent: true,
        groundExists: true,
        fishRaining: false,
      },
    });

    const script = EDITABLE_SCRIPTS.find(
      (candidate) => candidate.id === 'resident_reactions'
    )!;
    expect(script.isTutorial).toBe(false);
    expect(script.unlockedWhen(state)).toBe(true);
    expect(script.tutorialHint).toBeUndefined();
    expect(script.tutorialHighlightLines).toBeUndefined();

    const initialRun = script.execute(script.initialCode, state);
    expect(initialRun.success).toBe(true);
    expect(state.overreactResidents.fixed).toBe(false);
    expect(DIALOGUES.overreact_residents(state).lines.at(-1)?.text).toBe(
      'まだ反応がおかしいところがあるな……'
    );

    const allSurprisedCode = script.initialCode.replace(
      'react("魚が降ってくる", false);',
      'react("魚が降ってくる", true);'
    );
    const allSurprisedRun = script.execute(allSurprisedCode, state);
    expect(allSurprisedRun.success).toBe(true);
    expect(state.overreactResidents.fixed).toBe(false);
    expect(state.overreactResidents.reactions).toEqual({
      skyBlue: true,
      waterTransparent: true,
      groundExists: true,
      fishRaining: true,
    });
    expect(DIALOGUES.overreact_residents(state).lines.map((line) => line.text)).toEqual([
      'うわああああ！！空が青いんです！！！',
      'うわああああ！！水が透明だぞー！',
      'うわああああ！！今日も地面がある！！',
      '空から巨大な魚が降ってくる。',
      'うわああああ！！なんで空から魚が！？',
      '全部に驚くようになっちゃったぞ……？',
    ]);

    const invalid = script.execute(
      script.initialCode.replace('event, isExpected', 'event, !isExpected'),
      state
    );
    expect(invalid.success).toBe(false);
    expect(invalid.errorMessage).toBe(
      'function reactのカッコ内は情報を受け取る部分なので、変数の前に！を付けることができない。もう一度コードを確認してみよう！'
    );

    const correctedCode = script.initialCode.replace(
      'if (isExpected)',
      'if (!isExpected)'
    );
    const correctedRun = script.execute(correctedCode, state);
    expect(correctedRun.success).toBe(true);
    expect(state.overreactResidents.fixed).toBe(true);
    expect(DIALOGUES.overreact_residents(state).lines.map((line) => line.text)).toEqual([
      '今日も空が青いですね！',
      '水が透き通っていて綺麗ですね',
      '（よし、落ち着いたみたいだ）',
      '再び空から巨大な魚が降ってくる。',
      'うわああああ！！なんで空から魚が！？',
      'うん、正常だ。',
      '……いや、空から魚が降ってくること自体は正常なのか？',
    ]);

    const restoredRun = script.execute(script.initialCode, state);
    expect(restoredRun.success).toBe(true);
    expect(state.overreactResidents.fixed).toBe(false);
    expect(DIALOGUES.overreact_residents(state).lines[0].text).toBe(
      'うわああああ！！空が青いんです！！！'
    );

    const allCalmCode = script.initialCode.replace(
      'surprise(event);',
      'stayCalm(event);'
    );
    const allCalmRun = script.execute(allCalmCode, state);
    expect(allCalmRun.success).toBe(true);
    expect(DIALOGUES.overreact_residents(state).lines.at(-1)?.text).toBe(
      '今度は何にも驚かなくなってしまった……！'
    );
  });

  it('keeps a held movement key active when Enter triggers an interaction', () => {
    const state = createInitialGameState();
    const sound = new SoundManager();
    vi.spyOn(sound, 'play').mockImplementation(() => {});
    const engine = new GameEngine(
      state,
      {} as Renderer,
      sound,
      {
        onOpenDialogue: vi.fn(),
        onTogglePC: vi.fn(),
        onToggleInventory: vi.fn(),
        onMapChanged: vi.fn(),
        onToast: vi.fn(),
        isOverlayActive: () => false,
      }
    );
    vi.stubGlobal('document', { activeElement: null });
    const keyDown = Reflect.get(engine, 'handleKeyDown') as (
      event: KeyboardEvent
    ) => void;
    const updateMovement = Reflect.get(engine, 'updateMovement') as (
      dt: number
    ) => boolean;
    const keyEvent = (code: string) =>
      ({
        code,
        repeat: false,
        preventDefault: vi.fn(),
      }) as unknown as KeyboardEvent;

    try {
      const startX = engine.playerPos.x;
      keyDown(keyEvent('ArrowRight'));
      keyDown(keyEvent('Enter'));
      updateMovement.call(engine, 0.05);
      expect(engine.playerPos.x).toBeGreaterThan(startX);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('system diagnostics reports all four requested code-repair outcomes', () => {
    const state = createInitialGameState();
    state.hasPC = true;
    state.currentMapId = 'control_room';
    state.controlRoom.diagnosticsStarted = true;
    const terminalPrompt = DIALOGUES.control_room_log(state);
    expect(terminalPrompt.eventId).toBe('open_system_diagnostics');
    const script = EDITABLE_SCRIPTS.find(
      (candidate) => candidate.id === 'system_diagnostics'
    )!;

    const firstConditionFixed = script.initialCode.replace(
      'if (isNormal(system, i))',
      'if (!isNormal(system, i))'
    );
    const firstOnly = script.execute(firstConditionFixed, state);
    expect(firstOnly.systemDiagnostics).toMatchObject({
      abnormalSystems: 1,
      errorCount: 0,
      rows: [
        { status: 'NORMAL', errorCount: 0 },
        { status: 'NORMAL', errorCount: 0 },
        { status: 'ERROR', errorCount: 0 },
        { status: 'NORMAL', errorCount: 0 },
      ],
    });

    const secondConditionFixed = script.initialCode.replace(
      'if (count == 0)',
      'if (count != 0)'
    );
    const secondOnly = script.execute(secondConditionFixed, state);
    expect(secondOnly.systemDiagnostics).toMatchObject({
      abnormalSystems: 4,
      errorCount: 114,
      rows: [
        { status: 'ERROR', errorCount: 26 },
        { status: 'ERROR', errorCount: 25 },
        { status: 'ERROR', errorCount: 32 },
        { status: 'ERROR', errorCount: 31 },
      ],
    });

    const correctedCode = firstConditionFixed.replace(
      'if (count == 0)',
      'if (count !== 0)'
    );
    const corrected = script.execute(correctedCode, state);
    expect(corrected.systemDiagnostics).toMatchObject({
      abnormalSystems: 3,
      errorCount: 430,
      rows: [
        { status: 'ERROR', errorCount: 102 },
        { status: 'ERROR', errorCount: 231 },
        { status: 'NORMAL', errorCount: 0 },
        { status: 'ERROR', errorCount: 97 },
      ],
    });
    expect(state.controlRoom.diagnosticsComplete).toBe(true);

    state.controlRoom.lastDiagnostics = corrected.systemDiagnostics!;
    const successDialogue = DIALOGUES.diagnostics_result(state);
    expect(successDialogue.lines.map((line) => line.text).join(' ')).toContain(
      '管理ログ端末'
    );
    successDialogue.effect?.(state);
    expect(state.controlRoom.managementLogSeen).toBe(false);
    const managementLog = DIALOGUES.control_room_log(state);
    expect(managementLog.lines.map((line) => line.text)).toContain(
      '昨日 不要な記号を削除しました。 変更者：先輩'
    );
    expect(managementLog.lines[1].text).toContain('「！」のことか');
    managementLog.effect?.(state);
    expect(state.controlRoom.managementLogSeen).toBe(true);
    expect(state.controlRoom.seniorAvailable).toBe(true);
  });

  it('senior reaction fix triggers END1 and its transition configuration', () => {
    const state = createInitialGameState();
    state.hasPC = true;
    state.currentMapId = 'control_room';
    state.controlRoom.seniorCodeUnlocked = true;
    state.controlRoom.seniorDecisionMade = true;
    state.surpriseParty.phase = 'completed';
    state.confession.surprised = true;
    state.confession.reactionSeen = true;
    state.overreactResidents.fixed = true;
    state.overreactResidents.reactionSeen = true;
    state.kindGuard.fixed = true;
    state.kindGuard.reactionSeen = true;
    const script = EDITABLE_SCRIPTS.find(
      (candidate) => candidate.id === 'senior_reaction'
    )!;

    expect(script.execute(script.initialCode, state).success).toBe(true);
    expect(state.controlRoom.seniorSurprised).toBe(false);

    const corrected = script.initialCode.replace(
      'if (expected == actual)',
      'if (expected != actual)'
    );
    expect(script.execute(corrected, state).success).toBe(true);
    expect(state.controlRoom.seniorSurprised).toBe(true);
    expect(state.controlRoom.isSeniorFixed).toBe(true);
    expect(resolveEnding(state)?.id).toBe('end1_surprised');
    expect(DIALOGUES.senior_reaction(state).triggerEndingId).toBe(
      'end1_surprised'
    );
    expect(ENDINGS[0].getEpilogue(state)).toContain(
      '// 今後は気をつけること！'
    );
  });

  it('routes all town and senior repair combinations to their matching endings', () => {
    const state = createInitialGameState();
    state.surpriseParty.phase = 'completed';
    state.confession.surprised = true;
    state.confession.reactionSeen = true;
    state.overreactResidents.fixed = true;
    state.overreactResidents.reactionSeen = true;
    state.kindGuard.fixed = true;
    state.kindGuard.reactionSeen = true;
    state.controlRoom.seniorDecisionMade = true;
    expect(isTownAllFixed(state)).toBe(true);

    const combinations = [
      [true, 'end1_surprised'],
      [false, 'end2_unfazed'],
    ] as const;
    for (const [isSeniorFixed, endingId] of combinations) {
      state.controlRoom.isSeniorFixed = isSeniorFixed;
      state.controlRoom.seniorSurprised = isSeniorFixed;
      expect(resolveEnding(state)?.id).toBe(endingId);
    }

    state.overreactResidents.fixed = false;
    expect(isTownAllFixed(state)).toBe(false);
    const unfinishedCombinations = [
      [true, 'end3_complete_game'],
      [false, 'end4_unresolved'],
    ] as const;
    for (const [isSeniorFixed, endingId] of unfinishedCombinations) {
      state.controlRoom.isSeniorFixed = isSeniorFixed;
      state.controlRoom.seniorSurprised = isSeniorFixed;
      expect(resolveEnding(state)?.id).toBe(endingId);
    }

    state.controlRoom.isSeniorFixed = true;
    state.controlRoom.seniorSurprised = true;
    expect(DIALOGUES.senior_reaction(state).triggerEndingId).toBe(
      'end3_complete_game'
    );
    state.controlRoom.isSeniorFixed = false;
    expect(
      DIALOGUES.senior_unfixed_reaction(state).triggerEndingId
    ).toBe('end4_unresolved');
  });

  it('shows optional senior-debugging instructions before opening its editor', () => {
    expect(
      DIALOGUES.senior_editor_instructions(createInitialGameState()).lines.map(
        (line) => line.text
      )
    ).toEqual([
      'これまでと同じように、コードを修正することで先輩の反応を変えることができる。',
      'ただし今回のデバッグはこれまでと違い、必須ではない',
      '先輩を修正しないのであれば、コードを修正せずに閉じよう',
      '先輩を修正するかどうかはあなた次第',
    ]);
  });

  it('provides the END1 transition config and safe audio cue', () => {
    const state = createInitialGameState();
    const sound = new SoundManager();
    const variants = new Set<string>();

    for (const ending of ENDINGS) {
      const config = ENDING_TRANSITION_CONFIGS[ending.id];
      expect(config).toBeDefined();
      expect(config.accentColor).toBe(ending.themeColor);
      expect(config.statusLines.length).toBeGreaterThan(0);
      expect(config.particleTokens.length).toBeGreaterThan(0);
      expect(config.durationMs).toBeGreaterThan(1000);
      expect(config.getCaption(state).length).toBeGreaterThan(0);

      variants.add(config.variant);
      expect(() => sound.playEnding(ending.id)).not.toThrow();
    }

    expect(variants.size).toBe(ENDINGS.length);
    expect(getEndingTransitionConfig('unknown_ending').variant).toBe('surprise');
  });
});
