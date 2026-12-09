import type { SoundManager } from '../engine/SoundManager';
import type {
  DialogueChoice,
  DialogueLine,
  GameState,
  InteractionResult,
} from '../types/game';
import { PORTRAITS, SPEAKER_DEFAULT_PORTRAITS } from '../data/portraits';

export interface DialogueCallbacks {
  onClose: (result: InteractionResult) => void;
  onTriggerEnding: (endingId: string) => void;
}

type PortraitPosition = NonNullable<DialogueLine['portraitPos']>;

interface PortraitSlot {
  image: HTMLImageElement;
  speaker?: string;
  portraitId?: string;
  loadToken: number;
}

/**
 * RPG画面下部に表示される会話・調査ダイアログウィンドウ。
 * [Enter] でページ送り・選択肢決定を行います。
 */
export class DialogueBox {
  public readonly root: HTMLElement;
  private speakerEl: HTMLElement;
  private textEl: HTMLElement;
  private choicesEl: HTMLElement;
  private promptEl: HTMLElement;
  private portraitSlots: Record<PortraitPosition, PortraitSlot>;
  private portraitAvailability = new Map<string, Promise<boolean>>();
  private activePortraitPosition?: PortraitPosition;

  private activeResult: InteractionResult | null = null;
  private lineIndex = 0;
  private selectedChoiceIndex = 0;
  private isOpen = false;

  constructor(
    private state: GameState,
    private sound: SoundManager,
    private callbacks: DialogueCallbacks
  ) {
    this.root = document.createElement('div');
    this.root.className = 'dialogue-overlay hidden';

    const portraitStage = document.createElement('div');
    portraitStage.className = 'portrait-stage';
    const portraitSlots = {} as Record<PortraitPosition, PortraitSlot>;
    (['left', 'center', 'right'] as const).forEach((position) => {
      const image = document.createElement('img');
      image.className = `portrait-slot portrait-slot-${position}`;
      image.alt = '';
      image.hidden = true;
      image.setAttribute('aria-hidden', 'true');
      portraitSlots[position] = { image, loadToken: 0 };
      portraitStage.appendChild(image);
    });
    this.portraitSlots = portraitSlots;

    const box = document.createElement('div');
    box.className = 'dialogue-box';

    this.speakerEl = document.createElement('div');
    this.speakerEl.className = 'dialogue-speaker';

    this.textEl = document.createElement('div');
    this.textEl.className = 'dialogue-text';

    this.choicesEl = document.createElement('div');
    this.choicesEl.className = 'dialogue-choices hidden';

    this.promptEl = document.createElement('div');
    this.promptEl.className = 'dialogue-prompt';
    this.promptEl.textContent = 'Enter ▼';

    box.append(this.speakerEl, this.textEl, this.choicesEl, this.promptEl);
    this.root.append(portraitStage, box);

    box.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.choice-btn')) return;
      const onLastLine =
        this.activeResult &&
        this.lineIndex >= this.activeResult.lines.length - 1;
      if (onLastLine && this.activeResult?.choices?.length) return;
      this.advance();
    });
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public show(result: InteractionResult): void {
    this.activeResult = result;
    this.lineIndex = 0;
    this.selectedChoiceIndex = 0;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.renderCurrentLine();
  }

  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.isOpen || !this.activeResult) return false;

    const isEnter = e.code === 'Enter' || e.code === 'NumpadEnter';
    const onLastLine = this.lineIndex >= this.activeResult.lines.length - 1;
    const choices = this.activeResult.choices;

    if (onLastLine && choices && choices.length > 0) {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        e.preventDefault();
        this.selectedChoiceIndex =
          (this.selectedChoiceIndex - 1 + choices.length) % choices.length;
        this.sound.play('talk');
        this.renderChoices(choices);
        return true;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        e.preventDefault();
        this.selectedChoiceIndex =
          (this.selectedChoiceIndex + 1) % choices.length;
        this.sound.play('talk');
        this.renderChoices(choices);
        return true;
      }
      if (isEnter) {
        e.preventDefault();
        if (!e.repeat) {
          this.choose(choices[this.selectedChoiceIndex]);
        }
        return true;
      }
      return true;
    }

    if (isEnter || e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        this.advance();
      }
      return true;
    }

    return true;
  }

  private advance(): void {
    if (!this.activeResult) return;

    if (this.lineIndex < this.activeResult.lines.length - 1) {
      this.lineIndex++;
      this.sound.play('talk');
      this.renderCurrentLine();
      return;
    }

    this.finishResult(this.activeResult);
  }

  private choose(choice: DialogueChoice): void {
    const nextResult = choice.action(this.state);
    if (nextResult.sfx) this.sound.play(nextResult.sfx);
    this.show(nextResult);
  }

  private finishResult(result: InteractionResult): void {
    this.clearPortraits();
    if (result.effect) {
      result.effect(this.state);
    }
    const endingId = result.triggerEndingId;

    this.isOpen = false;
    this.activeResult = null;
    this.root.classList.add('hidden');
    this.callbacks.onClose(result);

    if (endingId) {
      this.callbacks.onTriggerEnding(endingId);
    }
  }

  private renderCurrentLine(): void {
    if (!this.activeResult) return;
    const line = this.activeResult.lines[this.lineIndex];
    if (!line) return;

    this.renderPortrait(line);

    if (line.speaker) {
      this.speakerEl.textContent = line.speaker;
      this.speakerEl.classList.remove('hidden');
    } else {
      this.speakerEl.classList.add('hidden');
    }

    this.textEl.textContent = line.text;

    const onLastLine = this.lineIndex >= this.activeResult.lines.length - 1;
    const choices = this.activeResult.choices;

    if (onLastLine && choices && choices.length > 0) {
      this.promptEl.classList.add('hidden');
      this.choicesEl.classList.remove('hidden');
      this.renderChoices(choices);
    } else {
      this.choicesEl.classList.add('hidden');
      this.promptEl.classList.remove('hidden');
    }
  }

  private renderPortrait(line: DialogueLine): void {
    if (line.clearPortraits) {
      this.clearPortraits();
    }

    const portraitId =
      line.portraitId ??
      (line.speaker ? SPEAKER_DEFAULT_PORTRAITS[line.speaker] : undefined);
    let activePosition: PortraitPosition | undefined;

    if (portraitId) {
      const existingPosition = (['left', 'center', 'right'] as const).find(
        (position) => {
          const slot = this.portraitSlots[position];
          return (
            (line.speaker !== undefined && slot.speaker === line.speaker) ||
            slot.portraitId === portraitId
          );
        }
      );
      const position =
        line.portraitPos ??
        existingPosition ??
        this.getNextPortraitPosition();

      if (line.portraitPos) {
        (['left', 'center', 'right'] as const).forEach((slotPosition) => {
          if (
            slotPosition !== position &&
            line.speaker !== undefined &&
            this.portraitSlots[slotPosition].speaker === line.speaker
          ) {
            this.clearPortraitSlot(slotPosition);
          }
        });
      }

      const slot = this.portraitSlots[position];
      this.clearPortraitSlot(position);
      const url = PORTRAITS[portraitId];
      if (url) {
        slot.speaker = line.speaker;
        slot.portraitId = portraitId;
        void this.loadPortrait(position, portraitId, url, slot.loadToken);
        activePosition = position;
      }
    }

    this.activePortraitPosition = activePosition;
    (['left', 'center', 'right'] as const).forEach((position) => {
      const { image, portraitId: slotPortraitId } = this.portraitSlots[position];
      image.classList.toggle(
        'is-speaking',
        position === activePosition && slotPortraitId !== undefined
      );
      image.classList.toggle(
        'is-previous',
        position !== activePosition && slotPortraitId !== undefined
      );
    });
  }

  private getNextPortraitPosition(): PortraitPosition {
    const positions = ['center', 'right', 'left'] as const;
    return (
      positions.find(
        (position) => this.portraitSlots[position].portraitId === undefined
      ) ??
      positions.find((position) => position !== this.activePortraitPosition) ??
      'center'
    );
  }

  private clearPortraitSlot(position: PortraitPosition): void {
    const slot = this.portraitSlots[position];
    slot.loadToken++;
    slot.image.onerror = null;
    slot.image.removeAttribute('src');
    slot.image.hidden = true;
    slot.image.classList.remove('is-speaking', 'is-previous');
    slot.speaker = undefined;
    slot.portraitId = undefined;
  }

  private async loadPortrait(
    position: PortraitPosition,
    portraitId: string,
    url: string,
    loadToken: number
  ): Promise<void> {
    const available = await this.isPortraitAvailable(url);
    const slot = this.portraitSlots[position];
    if (slot.loadToken !== loadToken || slot.portraitId !== portraitId) return;
    if (!available) {
      this.clearPortraitSlot(position);
      return;
    }

    slot.image.onerror = () => {
      if (slot.loadToken === loadToken) {
        this.clearPortraitSlot(position);
      }
    };
    slot.image.src = url;
    slot.image.hidden = false;
  }

  private isPortraitAvailable(url: string): Promise<boolean> {
    const cached = this.portraitAvailability.get(url);
    if (cached) return cached;

    const availability = (async () => {
      try {
        const response = await fetch(url, {
          method: 'HEAD',
          cache: 'no-store',
        });
        const contentType = response.headers.get('content-type');
        return (
          response.ok &&
          (contentType === null || contentType.startsWith('image/'))
        );
      } catch {
        return false;
      }
    })();

    this.portraitAvailability.set(url, availability);
    void availability.then((available) => {
      if (!available && this.portraitAvailability.get(url) === availability) {
        this.portraitAvailability.delete(url);
      }
    });
    return availability;
  }

  private clearPortraits(): void {
    (['left', 'center', 'right'] as const).forEach((position) => {
      this.clearPortraitSlot(position);
    });
    this.activePortraitPosition = undefined;
  }

  private renderChoices(choices: DialogueChoice[]): void {
    this.choicesEl.innerHTML = '';
    choices.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-btn ${
        idx === this.selectedChoiceIndex ? 'selected' : ''
      }`;
      btn.textContent = `${idx === this.selectedChoiceIndex ? '▶ ' : '　'}${
        c.label
      }`;
      btn.addEventListener('click', () => this.choose(c));
      this.choicesEl.appendChild(btn);
    });
  }
}
