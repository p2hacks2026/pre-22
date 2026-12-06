import type { SoundManager } from '../engine/SoundManager';
import type {
  DialogueChoice,
  GameState,
  InteractionResult,
} from '../types/game';

export interface DialogueCallbacks {
  onClose: () => void;
  onTriggerEnding: (endingId: string) => void;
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
    this.root.appendChild(box);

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
    if (result.effect) {
      result.effect(this.state);
    }
    const endingId = result.triggerEndingId;

    this.isOpen = false;
    this.activeResult = null;
    this.root.classList.add('hidden');
    this.callbacks.onClose();

    if (endingId) {
      this.callbacks.onTriggerEnding(endingId);
    }
  }

  private renderCurrentLine(): void {
    if (!this.activeResult) return;
    const line = this.activeResult.lines[this.lineIndex];
    if (!line) return;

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
