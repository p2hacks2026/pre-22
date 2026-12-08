import { describe, expect, it } from 'vitest';
import { ENDINGS, resolveEnding } from '../../data/endings';
import { DIALOGUES } from '../../data/dialogues';
import { MAPS } from '../../data/maps';
import { ROOM_MAP } from '../../data/maps/roomMap';
import { EDITABLE_SCRIPTS } from '../../data/scripts';
import { createInitialGameState } from '../../data/storyState';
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
    expect(mainScripts.length).toBe(3);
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
