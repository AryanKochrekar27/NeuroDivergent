import { describeElement, generateSelector } from '../shared/selector';
import { createId } from '../shared/storage';
import type { ElementAction, ElementRule } from '../shared/types';

export const INSPECTOR_HOST_ID = 'nd-inspector-host';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface InspectorCallbacks {
  onSaveRule: (rule: ElementRule) => Promise<void>;
  onDeleteRuleBySelector: (selector: string) => Promise<void>;
  getExistingRule: (selector: string) => ElementRule | undefined;
  onExit: () => void;
}

export class ElementInspector {
  private active = false;
  private host: HTMLDivElement | null = null;
  private highlightBox: HTMLDivElement | null = null;
  private hoverLabel: HTMLDivElement | null = null;
  private toolbar: HTMLDivElement | null = null;

  private hoveredEl: Element | null = null;
  private selectedEl: Element | null = null;
  private draftRule: ElementRule | null = null;
  private previewStyleEl: HTMLStyleElement | null = null;

  private callbacks: InspectorCallbacks;

  private boundMove = (e: MouseEvent) => this.handleMove(e);
  private boundClick = (e: MouseEvent) => this.handleClick(e);
  private boundKey = (e: KeyboardEvent) => this.handleKey(e);
  private boundScroll = () => this.refreshHighlight();

  constructor(callbacks: InspectorCallbacks) {
    this.callbacks = callbacks;
  }

  isActive(): boolean {
    return this.active;
  }

  toggle(): boolean {
    if (this.active) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  start(): void {
    if (this.active) return;
    this.active = true;
    this.mountUI();
    document.addEventListener('mousemove', this.boundMove, true);
    document.addEventListener('click', this.boundClick, true);
    document.addEventListener('keydown', this.boundKey, true);
    window.addEventListener('scroll', this.boundScroll, { passive: true, capture: true });
    window.addEventListener('resize', this.boundScroll, { passive: true });
  }

  stop(): void {
    if (!this.active) return;
    this.active = false;
    this.hoveredEl = null;
    this.selectedEl = null;
    this.draftRule = null;
    this.clearPreview();
    document.removeEventListener('mousemove', this.boundMove, true);
    document.removeEventListener('click', this.boundClick, true);
    document.removeEventListener('keydown', this.boundKey, true);
    window.removeEventListener('scroll', this.boundScroll, true);
    window.removeEventListener('resize', this.boundScroll);
    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    this.callbacks.onExit();
  }

  private mountUI(): void {
    const existing = document.getElementById(INSPECTOR_HOST_ID);
    if (existing) existing.remove();

    const host = document.createElement('div');
    host.id = INSPECTOR_HOST_ID;
    host.style.cssText =
      'all: initial; position: fixed; inset: 0; width: 0; height: 0; pointer-events: none; z-index: 2147483647;';
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
      .hl-box {
        position: fixed;
        pointer-events: none;
        border: 2px solid #2f6f6a;
        background: rgba(47, 111, 106, 0.12);
        border-radius: 6px;
        z-index: 2147483645;
        display: none;
        transition: all 60ms ease-out;
      }
      .hl-box.selected {
        border-color: #c58b4e;
        background: rgba(197, 139, 78, 0.10);
        border-style: dashed;
      }
      .hl-label {
        position: fixed;
        pointer-events: none;
        z-index: 2147483646;
        display: none;
        background: #1d322e;
        color: #f4f7f5;
        font-size: 11px;
        font-weight: 600;
        padding: 4px 8px;
        border-radius: 6px;
        max-width: 280px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      }
      .banner {
        position: fixed;
        top: 14px;
        left: 50%;
        transform: translateX(-50%);
        pointer-events: auto;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 10px;
        background: #182b27;
        color: #f4f7f5;
        padding: 8px 14px;
        border-radius: 999px;
        font-size: 12px;
        box-shadow: 0 8px 28px rgba(0,0,0,0.24);
        border: 1px solid rgba(110, 196, 180, 0.35);
      }
      .banner button, .toolbar button {
        cursor: pointer;
        border: 1px solid rgba(255,255,255,0.18);
        background: rgba(255,255,255,0.08);
        color: inherit;
        border-radius: 8px;
        padding: 5px 10px;
        font-size: 12px;
        font-weight: 600;
      }
      .banner button:hover, .toolbar button:hover {
        background: rgba(255,255,255,0.16);
      }
      .toolbar {
        position: fixed;
        bottom: 18px;
        left: 50%;
        transform: translateX(-50%);
        pointer-events: auto;
        z-index: 2147483647;
        display: none;
        flex-direction: column;
        gap: 10px;
        width: min(640px, calc(100vw - 24px));
        background: #f8f6f0;
        color: #1d2a26;
        border: 1px solid #c4d1cb;
        border-radius: 16px;
        padding: 14px;
        box-shadow: 0 16px 48px rgba(15, 28, 24, 0.25);
      }
      .toolbar-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .toolbar-title {
        font-weight: 700;
        font-size: 13px;
        color: #152520;
      }
      .toolbar-sel {
        font-family: ui-monospace, Consolas, monospace;
        font-size: 10px;
        color: #51665e;
        max-width: 340px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .row-label {
        font-size: 11px;
        font-weight: 600;
        color: #4f635c;
        min-width: 58px;
      }
      .toolbar button {
        border: 1px solid #cad6d0;
        background: #eef2ef;
        color: #1f332e;
      }
      .toolbar button:hover { background: #dfe8e3; }
      .toolbar button.active {
        background: #2f6f6a;
        color: #ffffff;
        border-color: #2f6f6a;
      }
      .toolbar button.primary {
        background: #2f6f6a;
        color: #ffffff;
        border-color: #2f6f6a;
      }
      .toolbar button.danger {
        color: #9e322e;
        background: #faeae9;
        border-color: #e6c0be;
      }
      .color-wrap {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        color: #445851;
      }
      input[type="color"] {
        width: 24px;
        height: 24px;
        padding: 0;
        border: 1px solid #c4d1cb;
        border-radius: 6px;
        background: transparent;
        cursor: pointer;
      }
      .val-chip {
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        min-width: 38px;
        text-align: center;
        font-weight: 600;
        color: #2a3e38;
      }
    `;
    shadow.appendChild(style);

    const hlBox = document.createElement('div');
    hlBox.className = 'hl-box';
    shadow.appendChild(hlBox);

    const hlLabel = document.createElement('div');
    hlLabel.className = 'hl-label';
    shadow.appendChild(hlLabel);

    const banner = document.createElement('div');
    banner.className = 'banner';
    banner.innerHTML = `
      <span>◎ <strong>Element Customizer</strong> — Click any element on this page to customize it</span>
      <button type="button" data-act="done">Done (Esc)</button>
    `;
    banner.querySelector('[data-act="done"]')?.addEventListener('click', () => this.stop());
    shadow.appendChild(banner);

    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';
    shadow.appendChild(toolbar);

    this.host = host;
    this.highlightBox = hlBox;
    this.hoverLabel = hlLabel;
    this.toolbar = toolbar;
    document.documentElement.appendChild(host);
  }

  private isOwnElement(el: EventTarget | null): boolean {
    if (!(el instanceof Node)) return false;
    return (
      el === this.host ||
      Boolean(this.host?.contains(el)) ||
      (el instanceof Element && el.id === 'nd-overlay-host')
    );
  }

  private handleMove(e: MouseEvent): void {
    if (!this.active || this.selectedEl) return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || this.isOwnElement(target) || target === document.documentElement || target === document.body) {
      return;
    }
    this.hoveredEl = target;
    this.positionHighlight(target, false);
  }

  private handleClick(e: MouseEvent): void {
    if (!this.active) return;
    if (this.isOwnElement(e.target)) return;
    e.preventDefault();
    e.stopPropagation();

    const target = e.target as Element;
    if (!target || target === document.documentElement || target === document.body) return;
    this.selectElement(target);
  }

  private handleKey(e: KeyboardEvent): void {
    if (!this.active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (this.selectedEl) {
        this.selectedEl = null;
        this.draftRule = null;
        this.clearPreview();
        if (this.toolbar) this.toolbar.style.display = 'none';
      } else {
        this.stop();
      }
    }
  }

  private selectElement(el: Element): void {
    this.selectedEl = el;
    const selector = generateSelector(el);
    const existing = this.callbacks.getExistingRule(selector);
    this.draftRule = existing
      ? { ...existing }
      : {
          id: createId('el'),
          selector,
          label: describeElement(el),
          action: 'none',
          fontScale: 100,
          order: 0,
          nudgeX: 0,
          nudgeY: 0,
          enabled: true,
          createdAt: Date.now(),
        };
    this.positionHighlight(el, true);
    this.renderToolbar();
    this.applyPreview();
  }

  private positionHighlight(el: Element, selected: boolean): void {
    if (!this.highlightBox || !this.hoverLabel) return;
    const rect = el.getBoundingClientRect();
    this.highlightBox.style.display = 'block';
    this.highlightBox.classList.toggle('selected', selected);
    this.highlightBox.style.top = `${Math.max(0, rect.top - 2)}px`;
    this.highlightBox.style.left = `${Math.max(0, rect.left - 2)}px`;
    this.highlightBox.style.width = `${rect.width + 4}px`;
    this.highlightBox.style.height = `${rect.height + 4}px`;

    this.hoverLabel.style.display = 'block';
    this.hoverLabel.textContent = describeElement(el);
    this.hoverLabel.style.top = `${Math.max(6, rect.top - 28)}px`;
    this.hoverLabel.style.left = `${Math.max(6, Math.min(window.innerWidth - 290, rect.left))}px`;
  }

  private refreshHighlight(): void {
    const el = this.selectedEl || this.hoveredEl;
    if (el && el.isConnected) {
      this.positionHighlight(el, Boolean(this.selectedEl));
    }
  }

  private applyPreview(): void {
    if (!this.draftRule) {
      this.clearPreview();
      return;
    }
    if (!this.previewStyleEl) {
      this.previewStyleEl = document.createElement('style');
      this.previewStyleEl.id = 'nd-inspector-preview';
      document.head.appendChild(this.previewStyleEl);
    }
    const r = this.draftRule;
    const decls: string[] = [];
    if (r.action === 'hide') decls.push('opacity: 0.14 !important; outline: 2px dashed #b44 !important;');
    if (r.action === 'dim') decls.push('opacity: 0.22 !important;');
    if (r.action === 'collapse') decls.push('max-height: 28px !important; overflow: hidden !important; opacity: 0.45 !important;');
    if (r.action === 'focus') decls.push('outline: 2px solid #2f6f6a !important; box-shadow: 0 8px 30px rgba(0,0,0,0.16) !important;');
    if (r.fontScale && r.fontScale !== 100) decls.push(`font-size: ${r.fontScale}% !important;`);
    if (r.textColor) decls.push(`color: ${r.textColor} !important;`);
    if (r.backgroundColor) decls.push(`background-color: ${r.backgroundColor} !important;`);
    if (typeof r.padding === 'number') decls.push(`padding: ${r.padding}px !important;`);
    if (typeof r.borderRadius === 'number') decls.push(`border-radius: ${r.borderRadius}px !important;`);
    if (typeof r.order === 'number' && r.order !== 0) decls.push(`order: ${r.order} !important;`);
    if ((r.nudgeX || 0) !== 0 || (r.nudgeY || 0) !== 0) {
      decls.push(`transform: translate(${r.nudgeX || 0}px, ${r.nudgeY || 0}px) !important;`);
    }
    this.previewStyleEl.textContent = decls.length ? `${r.selector} { ${decls.join(' ')} }` : '';
  }

  private clearPreview(): void {
    if (this.previewStyleEl) {
      this.previewStyleEl.remove();
      this.previewStyleEl = null;
    }
  }

  private renderToolbar(): void {
    if (!this.toolbar || !this.draftRule) return;
    const r = this.draftRule;
    this.toolbar.style.display = 'flex';

    const actionButtons: { id: ElementAction; label: string }[] = [
      { id: 'none', label: 'Keep' },
      { id: 'hide', label: 'Hide' },
      { id: 'dim', label: 'Dim' },
      { id: 'collapse', label: 'Collapse' },
      { id: 'focus', label: 'Focus' },
    ];

    this.toolbar.innerHTML = `
      <div class="toolbar-header">
        <div>
          <div class="toolbar-title">${escapeHtml(r.label)}</div>
          <div class="toolbar-sel" title="${escapeHtml(r.selector)}">${escapeHtml(r.selector)}</div>
        </div>
        <div class="row">
          <button type="button" data-act="parent" title="Select parent container">↑ Parent</button>
          <button type="button" data-act="close">Cancel</button>
        </div>
      </div>

      <div class="row">
        <span class="row-label">Action</span>
        ${actionButtons
          .map(
            (a) =>
              `<button type="button" data-action="${a.id}" class="${r.action === a.id ? 'active' : ''}">${a.label}</button>`,
          )
          .join('')}
      </div>

      <div class="row">
        <span class="row-label">Text</span>
        <button type="button" data-act="font-down">A−</button>
        <span class="val-chip">${r.fontScale || 100}%</span>
        <button type="button" data-act="font-up">A+</button>
        <label class="color-wrap">Text <input type="color" data-field="textColor" value="${r.textColor || '#1f2926'}" /></label>
        <label class="color-wrap">BG <input type="color" data-field="backgroundColor" value="${r.backgroundColor || '#eef2ef'}" /></label>
        <button type="button" data-act="clear-colors">Clear Colors</button>
      </div>

      <div class="row">
        <span class="row-label">Reorder</span>
        <button type="button" data-act="order-prev" title="Move earlier inside flex/grid parent">← Order</button>
        <span class="val-chip">${r.order || 0}</span>
        <button type="button" data-act="order-next" title="Move later inside flex/grid parent">Order →</button>
        <span class="row-label" style="min-width:42px;margin-left:8px;">Nudge</span>
        <button type="button" data-act="nudge-l">←</button>
        <button type="button" data-act="nudge-u">↑</button>
        <button type="button" data-act="nudge-d">↓</button>
        <button type="button" data-act="nudge-r">→</button>
      </div>

      <div class="row" style="justify-content: space-between; margin-top: 4px;">
        <button type="button" class="danger" data-act="delete">Remove rule</button>
        <div class="row">
          <button type="button" data-act="save-keep">Save & Pick Another</button>
          <button type="button" class="primary" data-act="save-done">Save Rule</button>
        </div>
      </div>
    `;

    this.toolbar.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.draftRule) return;
        this.draftRule.action = btn.dataset.action as ElementAction;
        this.renderToolbar();
        this.applyPreview();
      });
    });

    this.toolbar.querySelectorAll<HTMLInputElement>('input[type="color"]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (!this.draftRule) return;
        if (inp.dataset.field === 'textColor') this.draftRule.textColor = inp.value;
        if (inp.dataset.field === 'backgroundColor') this.draftRule.backgroundColor = inp.value;
        this.applyPreview();
      });
    });

    const on = (act: string, fn: () => void) => {
      this.toolbar?.querySelector(`[data-act="${act}"]`)?.addEventListener('click', fn);
    };

    on('parent', () => {
      const parent = this.selectedEl?.parentElement;
      if (parent && parent !== document.body && parent !== document.documentElement) {
        this.selectElement(parent);
      }
    });
    on('close', () => {
      this.selectedEl = null;
      this.draftRule = null;
      this.clearPreview();
      if (this.toolbar) this.toolbar.style.display = 'none';
    });
    on('font-down', () => {
      if (!this.draftRule) return;
      this.draftRule.fontScale = Math.max(70, (this.draftRule.fontScale || 100) - 8);
      this.renderToolbar();
      this.applyPreview();
    });
    on('font-up', () => {
      if (!this.draftRule) return;
      this.draftRule.fontScale = Math.min(180, (this.draftRule.fontScale || 100) + 8);
      this.renderToolbar();
      this.applyPreview();
    });
    on('clear-colors', () => {
      if (!this.draftRule) return;
      delete this.draftRule.textColor;
      delete this.draftRule.backgroundColor;
      this.applyPreview();
    });
    on('order-prev', () => {
      if (!this.draftRule) return;
      this.draftRule.order = Math.max(-10, (this.draftRule.order || 0) - 1);
      this.renderToolbar();
      this.applyPreview();
    });
    on('order-next', () => {
      if (!this.draftRule) return;
      this.draftRule.order = Math.min(10, (this.draftRule.order || 0) + 1);
      this.renderToolbar();
      this.applyPreview();
    });
    on('nudge-l', () => {
      if (!this.draftRule) return;
      this.draftRule.nudgeX = (this.draftRule.nudgeX || 0) - 12;
      this.applyPreview();
    });
    on('nudge-r', () => {
      if (!this.draftRule) return;
      this.draftRule.nudgeX = (this.draftRule.nudgeX || 0) + 12;
      this.applyPreview();
    });
    on('nudge-u', () => {
      if (!this.draftRule) return;
      this.draftRule.nudgeY = (this.draftRule.nudgeY || 0) - 12;
      this.applyPreview();
    });
    on('nudge-d', () => {
      if (!this.draftRule) return;
      this.draftRule.nudgeY = (this.draftRule.nudgeY || 0) + 12;
      this.applyPreview();
    });
    on('delete', async () => {
      if (!this.draftRule) return;
      const sel = this.draftRule.selector;
      this.clearPreview();
      await this.callbacks.onDeleteRuleBySelector(sel);
      this.selectedEl = null;
      this.draftRule = null;
      if (this.toolbar) this.toolbar.style.display = 'none';
    });
    on('save-keep', async () => {
      if (!this.draftRule) return;
      const rule = { ...this.draftRule, enabled: true };
      this.clearPreview();
      await this.callbacks.onSaveRule(rule);
      this.selectedEl = null;
      this.draftRule = null;
      if (this.toolbar) this.toolbar.style.display = 'none';
    });
    on('save-done', async () => {
      if (!this.draftRule) return;
      const rule = { ...this.draftRule, enabled: true };
      this.clearPreview();
      await this.callbacks.onSaveRule(rule);
      this.stop();
    });
  }
}
