import { describe, expect, it } from 'vitest';
import { ENDINGS, resolveEnding } from '../../data/endings';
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
