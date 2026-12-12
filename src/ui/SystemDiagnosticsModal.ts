/**
 * ゲーム内システム診断の走査数・エラー数・異常状態を表示するモーダル。
 * システム別の比率バーと集計結果により、プレイヤーコードの診断出力を可視化する。
 */
import type { SystemDiagnosticsReport } from '../types/game';

/** SYSTEM DIAGNOSTICS の走査結果を表・棒グラフ・総数で表示するモーダル。 */
export class SystemDiagnosticsModal {
  public readonly root: HTMLElement;
  private contentEl: HTMLElement;
  private closeButton: HTMLButtonElement;
  private isOpen = false;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'diagnostics-backdrop hidden';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'System diagnostics');

    const panel = document.createElement('section');
    panel.className = 'diagnostics-panel';

    const header = document.createElement('header');
    header.className = 'diagnostics-header';
    const title = document.createElement('strong');
    title.textContent = 'SYSTEM DIAGNOSTICS';
    const complete = document.createElement('span');
    complete.textContent = 'SCAN COMPLETE';
    header.append(title, complete);

    this.contentEl = document.createElement('div');
    this.contentEl.className = 'diagnostics-content';

    this.closeButton = document.createElement('button');
    this.closeButton.type = 'button';
    this.closeButton.className = 'diagnostics-close';
    this.closeButton.textContent = '閉じる';
    this.closeButton.addEventListener('click', () => this.close());

    panel.append(header, this.contentEl, this.closeButton);
    this.root.appendChild(panel);
    this.root.addEventListener('click', (event) => {
      if (event.target === this.root) this.close();
    });
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  /** 最新の診断レポートを描画し、閉じる操作へフォーカスを移す。 */
  public open(report: SystemDiagnosticsReport): void {
    this.render(report);
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.closeButton.focus();
  }

  /** 診断結果を保持したままモーダルのみを閉じる。 */
  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
  }

  public handleKeyDown(event: KeyboardEvent): boolean {
    if (!this.isOpen) return false;
    if (
      event.code === 'Escape' ||
      event.code === 'Enter' ||
      event.code === 'NumpadEnter' ||
      event.code === 'Space'
    ) {
      event.preventDefault();
      if (!event.repeat) this.close();
    }
    return true;
  }

  /** 各システムの正常・エラー件数と、全体の集計結果をDOMへ反映する。 */
  private render(report: SystemDiagnosticsReport): void {
    this.contentEl.innerHTML = '';
    const rows = document.createElement('div');
    rows.className = 'diagnostics-rows';

    for (const result of report.rows) {
      const row = document.createElement('section');
      row.className = 'diagnostics-row';

      const heading = document.createElement('div');
      heading.className = 'diagnostics-row-heading';
      const name = document.createElement('strong');
      name.textContent = result.systemName;
      const status = document.createElement('span');
      status.className = `diagnostics-status ${result.status.toLowerCase()}`;
      status.textContent = result.status;
      heading.append(name, status);

      const bar = document.createElement('div');
      bar.className = 'diagnostics-bar';
      bar.setAttribute('role', 'img');
      bar.setAttribute(
        'aria-label',
        `${result.errorCount} errors, ${result.normalCount} normal`
      );
      const errorBar = document.createElement('span');
      errorBar.className = 'diagnostics-bar-error';
      errorBar.style.width = `${this.getPercent(result.errorCount, result.total)}%`;
      const normalBar = document.createElement('span');
      normalBar.className = 'diagnostics-bar-normal';
      normalBar.style.width = `${this.getPercent(result.normalCount, result.total)}%`;
      bar.append(errorBar, normalBar);

      const details = document.createElement('div');
      details.className = 'diagnostics-row-details';
      const scanned = document.createElement('span');
      scanned.textContent = `調査完了 : ${result.scanned} / ${result.total}`;
      const errors = document.createElement('span');
      errors.textContent = `エラー : ${result.errorCount}件`;
      details.append(scanned, errors);

      row.append(heading, bar, details);
      rows.appendChild(row);
    }

    const summary = document.createElement('div');
    summary.className = 'diagnostics-summary';
    this.appendSummary(
      summary,
      '総調査項目数',
      `${report.scannedItems} / ${report.totalItems}`
    );
    this.appendSummary(
      summary,
      '異常システム数',
      `${report.abnormalSystems} / ${report.rows.length}`,
      report.abnormalSystems > 0 ? 'error' : 'normal'
    );

    const status = document.createElement('section');
    status.className = `diagnostics-result ${
      report.errorCount === 0 && report.abnormalSystems === 0
        ? 'normal'
        : 'error'
    }`;
    const resultHeading = document.createElement('strong');
    resultHeading.textContent =
      report.errorCount === 0 && report.abnormalSystems === 0
        ? '✓ ALL SYSTEMS NORMAL'
        : '⚠ SYSTEM ERROR';
    const totalLabel = document.createElement('span');
    totalLabel.textContent = '検出されたエラー総件数';
    const total = document.createElement('strong');
    total.className = 'diagnostics-error-total';
    total.textContent = `${report.errorCount} 件`;
    status.append(resultHeading, totalLabel, total);

    // 特定の大規模異常を検出した場合だけ、管理ログ確認を促す警告を追加する。
    if (report.abnormalSystems === 3 && report.errorCount === 430) {
      const warning = document.createElement('div');
      warning.className = 'diagnostics-warning';
      warning.innerHTML =
        '<strong>警告：大規模なシステム異常を検出</strong><span>システム管理ログを確認してください。</span>';
      status.appendChild(warning);
    }

    this.contentEl.append(rows, summary, status);
  }

  private appendSummary(
    parent: HTMLElement,
    label: string,
    value: string,
    tone = ''
  ): void {
    const cell = document.createElement('div');
    cell.className = `diagnostics-summary-cell ${tone}`;
    const labelEl = document.createElement('span');
    labelEl.textContent = label;
    const valueEl = document.createElement('strong');
    valueEl.textContent = value;
    cell.append(labelEl, valueEl);
    parent.appendChild(cell);
  }

  private getPercent(value: number, total: number): number {
    return total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
  }
}
