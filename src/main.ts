/**
 * ブラウザー画面、ゲームエンジン、各種UIを接続し、ゲーム全体の進行を管理する。
 */
import { createInitialGameState } from './data/storyState';
import { DIALOGUES } from './data/dialogues';
import { GameEngine } from './engine/GameEngine';
import { Renderer } from './engine/Renderer';
import { SoundManager } from './engine/SoundManager';
import './styles.css';
import type { GameState, MapDefinition, ScreenMode } from './types/game';
import { DialogueBox } from './ui/DialogueBox';
import { EndingScreen } from './ui/EndingScreen';
import { EndingTransition } from './ui/EndingTransition';
import { GameMenuModal } from './ui/GameMenuModal';
import { IntroScreen } from './ui/IntroScreen';
import { InventoryModal } from './ui/InventoryModal';
import { PCEditorModal } from './ui/PCEditorModal';
import { SystemDiagnosticsModal } from './ui/SystemDiagnosticsModal';
import { TitleScreen } from './ui/TitleScreen';

/** タイトルからゲーム本編、イベント分岐、エンディングまでの画面遷移を統括する。 */
class AppController {
  private state: GameState = createInitialGameState();
  private screenMode: ScreenMode = 'title';
  private sound = new SoundManager();

  private appEl: HTMLElement;
  private canvas: HTMLCanvasElement;
  private hudEl: HTMLElement;
  private areaNameEl: HTMLElement;
  private areaSubEl: HTMLElement;
  private pcHintPillEl: HTMLElement;
  private toastContainerEl: HTMLElement;

  private renderer: Renderer;
  private engine: GameEngine;

  private titleScreen: TitleScreen;
  private introScreen: IntroScreen;
  private dialogueBox: DialogueBox;
  private pcModal: PCEditorModal;
  private inventoryModal: InventoryModal;
  private endingScreen: EndingScreen;
  private endingTransition: EndingTransition;
  private diagnosticsModal: SystemDiagnosticsModal;
  private menuModal: GameMenuModal;
  private pendingConfessionReaction = false;
  private firstHomeExitDialogueSeen = false;
  private controlRoomDirectionDialogueSeen = false;

  constructor() {
    this.appEl = document.getElementById('app')!;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'game-canvas';

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'game-hud hidden';
    this.hudEl.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-area-name"></div>
        <div class="hud-area-sub"></div>
      </div>
      <div class="hud-top-right">
        <div class="hud-key-pill"><kbd>WASD</kbd> 移動</div>
        <div class="hud-key-pill"><kbd>Enter</kbd> 調べる</div>
        <div class="hud-key-pill"><kbd>E</kbd> 所持品</div>
        <div class="hud-key-pill pc-pill locked"><kbd>Space</kbd> PC未所持</div>
        <button type="button" class="hud-menu-btn">メニュー [Esc]</button>
        <button type="button" class="hud-mute-btn" title="効果音 ON/OFF">🔊</button>
      </div>
    `;
    this.areaNameEl = this.hudEl.querySelector('.hud-area-name')!;
    this.areaSubEl = this.hudEl.querySelector('.hud-area-sub')!;
    this.pcHintPillEl = this.hudEl.querySelector('.pc-pill')!;

    const muteBtn = this.hudEl.querySelector('.hud-mute-btn')!;
    muteBtn.addEventListener('click', () => {
      this.sound.muted = !this.sound.muted;
      muteBtn.textContent = this.sound.muted ? '🔇' : '🔊';
    });
    this.hudEl
      .querySelector('.hud-menu-btn')
      ?.addEventListener('click', () => this.menuModal.open());

    this.toastContainerEl = document.createElement('div');
    this.toastContainerEl.className = 'toast-container';

    this.renderer = new Renderer(this.canvas);

    this.dialogueBox = new DialogueBox(this.state, this.sound, {
      onClose: (result) => {
        if (this.screenMode === 'intro') {
          this.dialogueBox.root.style.zIndex = '';
          this.introScreen.beginBootSequence();
          return;
        }
        this.refreshHud();
        // 端末の案内を閉じたら診断スクリプトを選択したPCエディタへ移る。
        if (result.eventId === 'open_system_diagnostics') {
          this.pcModal.open(undefined, 'system_diagnostics');
          return;
        }
        if (
          this.state.controlRoom.seniorCodeUnlocked &&
          !this.state.controlRoom.seniorScriptOpened
        ) {
          this.state.controlRoom.seniorScriptOpened = true;
          // 先輩との会話直後だけ、任意のコード修正について案内してから編集を始める。
          this.pcModal.open(
            DIALOGUES.senior_editor_instructions(this.state),
            'senior_reaction'
          );
          return;
        }
        if (
          this.pendingConfessionReaction &&
          this.state.currentMapId === 'beach'
        ) {
          this.pendingConfessionReaction = false;
          this.dialogueBox.show(DIALOGUES.confession_event(this.state));
          return;
        }
        this.maybeShowControlRoomDirection();
      },
      onTriggerEnding: (endingId) => {
        this.showEnding(endingId);
      },
    });

    this.diagnosticsModal = new SystemDiagnosticsModal();
    this.pcModal = new PCEditorModal(this.state, this.sound, {
      onClose: (
        girlBecameSurprised,
        confessionBecameSurprised,
        residentsReactionsChanged,
        kindGuardBecameFixed,
        diagnosticsRan,
        executedScriptIds
      ) => {
        this.refreshHud();
        // 先輩エディタを閉じた時点で修正の有無を確定し、街の修正状況と合わせて分岐する。
        if (
          this.state.controlRoom.seniorScriptOpened &&
          !this.state.controlRoom.seniorDecisionMade
        ) {
          this.state.controlRoom.seniorDecisionMade = true;
          this.dialogueBox.show(
            this.state.controlRoom.isSeniorFixed
              ? DIALOGUES.senior_reaction(this.state)
              : DIALOGUES.senior_unfixed_reaction(this.state)
          );
          return;
        }
        if (
          kindGuardBecameFixed &&
          this.state.currentMapId === 'jewelry_shop' &&
          !this.state.kindGuard.reactionSeen
        ) {
          this.dialogueBox.show(DIALOGUES.kind_guard_event(this.state));
          return;
        }
        if (
          (residentsReactionsChanged ||
            executedScriptIds.includes('resident_reactions')) &&
          this.state.currentMapId === 'residential'
        ) {
          this.dialogueBox.show(DIALOGUES.overreact_residents(this.state));
          return;
        }
        if (
          diagnosticsRan &&
          this.state.currentMapId === 'control_room' &&
          this.state.controlRoom.lastDiagnostics
        ) {
          this.dialogueBox.show(DIALOGUES.diagnostics_result(this.state));
          return;
        }
        if (
          girlBecameSurprised &&
          this.state.currentMapId === 'party_house' &&
          !this.state.surpriseParty.celebrationSeen
        ) {
          const reaction = DIALOGUES.surprise_party_reaction(this.state);
          this.state.surpriseParty.celebrationSeen = true;
          this.pendingConfessionReaction = confessionBecameSurprised;
          this.dialogueBox.show(reaction);
          return;
        }
        if (
          confessionBecameSurprised &&
          this.state.currentMapId === 'beach'
        ) {
          this.dialogueBox.show(DIALOGUES.confession_event(this.state));
          return;
        }
        this.maybeShowControlRoomDirection();
      },
      onWorldChanged: (notices) => {
        for (const msg of notices) {
          this.showToast(msg);
        }
        this.refreshHud();
      },
      onSystemDiagnostics: (report) => this.diagnosticsModal.open(report),
    });

    this.inventoryModal = new InventoryModal(this.state, this.sound, () => {
      this.refreshHud();
    });
    this.menuModal = new GameMenuModal(() => this.restartToTitle());

    this.engine = new GameEngine(this.state, this.renderer, this.sound, {
      onOpenDialogue: (result) => this.dialogueBox.show(result),
      onTogglePC: () => this.openPC(),
      onToggleInventory: () => this.inventoryModal.open(),
      onMapChanged: (map) => {
        this.updateAreaHud(map);
        if (map.id === 'town' && !this.firstHomeExitDialogueSeen) {
          this.firstHomeExitDialogueSeen = true;
          this.dialogueBox.show(DIALOGUES.first_home_exit(this.state));
        }
        if (map.id === 'jewelry_shop') {
          this.state.kindGuard.started = true;
        }
        if (map.id === 'party_house' && !this.state.surpriseParty.started) {
          this.dialogueBox.show(DIALOGUES.surprise_party_start(this.state));
        }
        // 管制室へ初めて入ったときだけ診断開始の導入会話を表示する。
        if (
          map.id === 'control_room' &&
          !this.state.controlRoom.diagnosticsStarted
        ) {
          this.dialogueBox.show(DIALOGUES.control_room_intro(this.state));
        }
        if (
          map.id === 'beach' &&
          this.pendingConfessionReaction &&
          !this.dialogueBox.openState
        ) {
          this.pendingConfessionReaction = false;
          this.dialogueBox.show(DIALOGUES.confession_event(this.state));
        }
      },
      onToast: (msg) => this.showToast(msg),
      isOverlayActive: () =>
        this.screenMode !== 'playing' ||
        this.dialogueBox.openState ||
        this.diagnosticsModal.openState ||
        this.pcModal.openState ||
        this.inventoryModal.openState ||
        this.menuModal.openState,
    });

    this.titleScreen = new TitleScreen((playerName) =>
      this.startIntro(playerName)
    );
    this.introScreen = new IntroScreen(this.state, this.sound, () =>
      this.enterRpgWorld()
    );
    this.endingScreen = new EndingScreen(() => this.restartToTitle());
    this.endingTransition = new EndingTransition();

    this.appEl.append(
      this.canvas,
      this.hudEl,
      this.toastContainerEl,
      this.dialogueBox.root,
      this.pcModal.root,
      this.diagnosticsModal.root,
      this.inventoryModal.root,
      this.menuModal.root,
      this.titleScreen.root,
      this.introScreen.root,
      this.endingScreen.root,
      this.endingTransition.root
    );

    window.addEventListener('keydown', this.handleGlobalKeyDown, {
      capture: true,
    });
    this.engine.start();
  }

  private handleGlobalKeyDown = (e: KeyboardEvent): void => {
    const isEnter = e.code === 'Enter' || e.code === 'NumpadEnter';

    if (this.screenMode === 'title') {
      if (isEnter && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.startIntro(this.titleScreen.getPlayerName());
      }
      return;
    }

    if (this.screenMode === 'intro' && this.dialogueBox.openState) {
      this.dialogueBox.handleKeyDown(e);
      e.stopImmediatePropagation();
      return;
    }

    if (this.screenMode !== 'playing') return;

    if (this.diagnosticsModal.openState) {
      this.diagnosticsModal.handleKeyDown(e);
      e.stopImmediatePropagation();
      return;
    }

    if (this.dialogueBox.openState) {
      this.dialogueBox.handleKeyDown(e);
      e.stopImmediatePropagation();
      return;
    }

    if (this.pcModal.openState) {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      const inEditor = activeTag === 'TEXTAREA' || activeTag === 'INPUT';
      if (
        (e.code === 'Escape' || (e.code === 'Space' && !inEditor)) &&
        !e.repeat
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.sound.play('open_pc');
        this.pcModal.close();
      } else if (
        (isEnter || e.code === 'NumpadEnter') &&
        !e.repeat &&
        !inEditor &&
        this.pcModal.advanceMonologue()
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      return;
    }

    if (this.menuModal.openState) {
      this.menuModal.handleKeyDown(e);
      e.stopImmediatePropagation();
      return;
    }

    if (this.inventoryModal.openState) {
      if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.sound.play('talk');
        this.inventoryModal.close();
      } else {
        this.inventoryModal.handleKeyDown(e);
        e.stopImmediatePropagation();
      }
      return;
    }

    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.menuModal.open();
    }
  };

  private startIntro(playerName: string): void {
    this.state.playerStats.name = playerName.trim() || '綾人';
    this.sound.play('open_pc');
    this.titleScreen.hide();
    this.screenMode = 'intro';
    this.engine.moveToMap('office', 5, 7, 'right');
    this.introScreen.show();
    this.dialogueBox.root.style.zIndex = '60';
    this.dialogueBox.show(DIALOGUES.office_senior(this.state));
    this.sound.play('talk');
  }

  /** 現在地やイベント進行に応じて、PCエディタで最初に開くスクリプトを選ぶ。 */
  private openPC(): void {
    if (
      this.state.surpriseParty.phase === 'party_started' &&
      !this.state.surpriseParty.pcOpenedForParty
    ) {
      this.pcModal.open(DIALOGUES.surprise_party_pc(this.state));
      return;
    }
    if (this.state.currentMapId === 'control_room') {
      const preferredScriptId = this.state.controlRoom.seniorCodeUnlocked
        ? 'senior_reaction'
        : this.state.controlRoom.diagnosticsStarted
          ? 'system_diagnostics'
          : undefined;
      this.pcModal.open(undefined, preferredScriptId);
      return;
    }
    this.pcModal.open();
  }

  private maybeShowControlRoomDirection(): void {
    if (
      this.controlRoomDirectionDialogueSeen ||
      this.state.currentMapId === 'control_room' ||
      !this.state.surpriseParty.girlSurprised ||
      !this.state.confession.surprised ||
      !this.state.overreactResidents.fixed ||
      !this.state.kindGuard.fixed
    ) {
      return;
    }

    this.controlRoomDirectionDialogueSeen = true;
    this.dialogueBox.show(DIALOGUES.control_room_direction(this.state));
  }

  /** イントロから本編へ切り替え、最初のマップと操作案内を表示する。 */
  private enterRpgWorld(): void {
    this.screenMode = 'playing';
    this.hudEl.classList.remove('hidden');
    this.engine.resetPositionToStart();
    this.refreshHud();

    this.dialogueBox.show({
      sfx: 'talk',
      lines: [
        {
          speaker: '綾人',
          text: '「デバッグモードでゲームを起動したら、本当にゲーム世界に入れたみたいだ……。」',
        },
        {
          speaker: '綾人',
          text: '「ここが開発中のゲームの世界か。先輩に頼まれた通り、まずは動作確認を始めよう。机の上のPCを調べてみるか。」',
        },
        {
          speaker: '操作ガイド',
          text: '[WASD] で移動、[Enter] で調べる・話す、[E] でインベントリが開けます。',
        },
      ],
    });
  }

  /** エンディングIDを状態へ記録し、専用演出の完了後に結果画面を開く。 */
  private showEnding(endingId: string): void {
    this.state.activeEndingId = endingId;
    this.screenMode = 'ending';
    this.hudEl.classList.add('hidden');
    this.sound.playEnding(endingId);
    this.endingTransition.play(endingId, this.state, () => {
      this.endingScreen.show(endingId, this.state);
    });
  }

  /** すべての分岐フラグとエディタ内容を初期化してタイトルへ戻る。 */
  private restartToTitle(): void {
    const fresh = createInitialGameState();
    Object.assign(this.state, fresh);
    this.pcModal.resetAllBuffers();
    this.menuModal.close();
    this.pendingConfessionReaction = false;
    this.firstHomeExitDialogueSeen = false;
    this.controlRoomDirectionDialogueSeen = false;
    this.endingTransition.cancel();
    this.endingScreen.hide();
    this.hudEl.classList.add('hidden');
    this.screenMode = 'title';
    this.engine.resetPositionToStart();
    this.titleScreen.show();
  }

  private updateAreaHud(map: MapDefinition): void {
    this.areaNameEl.textContent = map.name.replace(
      /綾人/g,
      () => this.state.playerStats.name
    );
    this.areaSubEl.textContent = map.subtitle;
  }

  private refreshHud(): void {
    if (this.state.hasPC) {
      this.pcHintPillEl.classList.remove('locked');
      this.pcHintPillEl.innerHTML = '<kbd>Space</kbd> PCを開く';
    } else {
      this.pcHintPillEl.classList.add('locked');
      this.pcHintPillEl.innerHTML = '<kbd>Space</kbd> PC未所持';
    }
  }

  private showToast(message: string): void {
    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.textContent = message;
    this.toastContainerEl.appendChild(toast);
    window.setTimeout(() => {
      toast.classList.add('fade-out');
      window.setTimeout(() => toast.remove(), 350);
    }, 3200);
  }
}

new AppController();
