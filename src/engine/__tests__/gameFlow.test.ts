import { describe, expect, it, vi } from 'vitest';
import { ENDINGS, resolveEnding } from '../../data/endings';
import { DIALOGUES } from '../../data/dialogues';
import { MAPS } from '../../data/maps';
import { ROOM_MAP } from '../../data/maps/roomMap';
import { PORTRAITS, SPEAKER_DEFAULT_PORTRAITS } from '../../data/portraits';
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

  it('room_door tutorial unlocks door when == is rewritten to !=', () => {
    const state = createInitialGameState();
    const roomDoor = EDITABLE_SCRIPTS.find((s) => s.id === 'room_door')!;
    expect(roomDoor.isTutorial).toBe(true);
    expect(roomDoor.tutorialHighlightLines?.length).toBeGreaterThan(0);

    const rewritten = roomDoor.initialCode.replace(
      'player.hasMasterKey == true',
      'player.hasMasterKey != true'
    );
    const res = roomDoor.execute(rewritten, state);
    expect(res.success).toBe(true);
    expect(state.door.roomLocked).toBe(false);
  });

  it('main story scripts have no tutorial markers', () => {
    const mainScripts = EDITABLE_SCRIPTS.filter((s) => !s.isTutorial);
    expect(mainScripts.length).toBe(4);
    for (const s of mainScripts) {
      expect(s.tutorialHighlightLines).toBeUndefined();
      expect(s.tutorialHint).toBeUndefined();
    }
  });

  it('town_gate opens when == is rewritten to !=', () => {
    const state = createInitialGameState();
    const gate = EDITABLE_SCRIPTS.find((s) => s.id === 'town_gate')!;
    const rewritten = gate.initialCode.replace('player.rank == "S"', 'player.rank != "S"');
    const res = gate.execute(rewritten, state);
    expect(res.success).toBe(true);
    expect(state.gate.northOpen).toBe(true);
  });

  it('town_villager cures Allen when ! is removed from !blessing', () => {
    const state = createInitialGameState();
    const villager = EDITABLE_SCRIPTS.find((s) => s.id === 'town_villager')!;
    const rewritten = villager.initialCode.replace('!blessing', 'blessing');
    const res = villager.execute(rewritten, state);
    expect(res.success).toBe(true);
    expect(state.npcState.allenCursed).toBe(false);
    expect(state.npcState.allenCanSpeak).toBe(true);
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
    ).toMatchObject({ targetTx: 7, targetTy: house.layout.length - 2 });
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
    expect(MAPS.beach.npcs.map((npc) => npc.spriteId)).toEqual([
      'confession_man',
      'confession_woman',
    ]);
    const beachEntrances = MAPS.town.warps.filter(
      (warp) => warp.targetMapId === 'beach'
    );
    expect(beachEntrances).toHaveLength(3);
    expect(beachEntrances.every((warp) => !warp.requireEnter && warp.ty === 13)).toBe(
      true
    );
    expect(MAPS.town.layout[13].slice(13, 16)).toBe('sss');
    expect(MAPS.beach.legend.w.kind).toBe('shoreline');
    expect(
      MAPS.beach.warps.filter((warp) => warp.targetMapId === 'town')
    ).toHaveLength(3);

    const shrineDoors = MAPS.shrine.warps.filter(
      (warp) => warp.targetMapId === 'control_room'
    );
    const state = createInitialGameState();
    expect(MAPS.shrine.layout[0].slice(6, 8)).toBe('DD');
    expect(shrineDoors.every((warp) => !warp.requireEnter)).toBe(true);
    expect(shrineDoors.every((warp) => warp.canWarp?.(state) === false)).toBe(true);
    state.surpriseParty.celebrationSeen = true;
    state.confession.reactionSeen = true;
    expect(shrineDoors.every((warp) => warp.canWarp?.(state) === true)).toBe(true);
    expect(MAPS.control_room.warps.some((warp) => warp.targetMapId === 'shrine')).toBe(
      true
    );

    state.hasPC = true;
    state.currentMapId = 'control_room';
    const audit = EDITABLE_SCRIPTS.find((script) => script.id === 'final_audit')!;
    expect(audit.unlockedWhen(state)).toBe(true);
    expect(DIALOGUES.control_room_terminal(state).lines[0].text).toContain(
      'AUDIT REQUIRED'
    );
    expect(audit.execute(audit.initialCode, state).success).toBe(true);
    expect(state.controlRoom.auditComplete).toBe(true);
    expect(DIALOGUES.control_room_terminal(state).lines[0].text).toContain(
      'AUDIT COMPLETE'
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
    expect(confession.tutorialHint).toBe(
      '!には真偽を反転させる働きがあるよ！例えば!falseはtrueになる。また、ifの条件式がtrueの時、ifの中の処理が実行されるよ！'
    );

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
    expect(PORTRAITS.ayato_normal).toBe('/portraits/ayato_normal.svg');
    expect(PORTRAITS.senior_normal).toBe('/portraits/senior_normal.svg');
    expect(SPEAKER_DEFAULT_PORTRAITS['綾人']).toBe('ayato_normal');
    expect(SPEAKER_DEFAULT_PORTRAITS['先輩プログラマー']).toBe('senior_normal');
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

  it('world_core resolves all 4 placeholder endings properly', () => {
    const coreScript = EDITABLE_SCRIPTS.find((s) => s.id === 'world_core')!;

    // 1. Escape ending
    {
      const state = createInitialGameState();
      const code = coreScript.initialCode.replace(
        'world.escapeGateReady == true',
        'world.escapeGateReady != true'
      );
      coreScript.execute(code, state);
      expect(resolveEnding(state)?.id).toBe('end_return_reality');
    }

    // 2. Creator (stay) ending
    {
      const state = createInitialGameState();
      const code = coreScript.initialCode.replace(
        'world.stabilityPatch != false',
        'world.stabilityPatch == false'
      );
      coreScript.execute(code, state);
      expect(resolveEnding(state)?.id).toBe('end_stay_creator');
    }

    // 3. True harmony ending (escape + worldSaved + Allen cured)
    {
      const state = createInitialGameState();
      state.npcState.allenCursed = false;
      const code = coreScript.initialCode
        .replace('world.escapeGateReady == true', 'world.escapeGateReady != true')
        .replace('world.stabilityPatch != false', 'world.stabilityPatch == false');
      coreScript.execute(code, state);
      expect(resolveEnding(state)?.id).toBe('end_true_harmony');
    }

    // 4. Collapse ending when safetyLock check is inverted
    {
      const state = createInitialGameState();
      const code = coreScript.initialCode.replace(
        'world.safetyLock == true',
        'world.safetyLock != true'
      );
      coreScript.execute(code, state);
      expect(resolveEnding(state)?.id).toBe('end_collapse');
    }
  });

  it('provides distinct transition configs and safe audio cues for every ending', () => {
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
    expect(getEndingTransitionConfig('unknown_ending').variant).toBe(
      'return_reality'
    );
  });
});
