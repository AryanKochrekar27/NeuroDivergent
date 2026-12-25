import type { FocusTimerSettings, ProfileSettings, ReadingSettings } from '../shared/types';

export const OVERLAY_HOST_ID = 'nd-overlay-host';

export class OverlayManager {
  private host: HTMLDivElement | null = null;

  private filterLayer: HTMLDivElement | null = null;
  private warmLayer: HTMLDivElement | null = null;
  private rulerTop: HTMLDivElement | null = null;
  private rulerBand: HTMLDivElement | null = null;
  private rulerBottom: HTMLDivElement | null = null;
  private timerPill: HTMLDivElement | null = null;
  private timerTimeEl: HTMLSpanElement | null = null;
  private timerLabelEl: HTMLSpanElement | null = null;
  private timerToggleBtn: HTMLButtonElement | null = null;

  private rulerEnabled = false;
  private rulerHeight = 46;
  private rulerY = 240;

  private timerSettings: FocusTimerSettings | null = null;
  private timerMode: 'focus' | 'break' = 'focus';
  private timerRemainingSec = 25 * 60;
  private timerRunning = false;
  private timerCollapsed = false;
  private timerInterval: number | null = null;

  private dragging = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private customPos: { x: number; y: number } | null = null;

  private boundMouseMove = (e: MouseEvent) => this.handleMouseMove(e);
  private boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private boundMouseUp = () => this.handleDragEnd();

  isTimerRunning(): boolean {
    return this.timerRunning;
  }

  private ensureHost(): void {
    if (this.host && this.host.isConnected) return;
    const existing = document.getElementById(OVERLAY_HOST_ID);
    if (existing) existing.remove();

    const host = document.createElement('div');
    host.id = OVERLAY_HOST_ID;
    host.style.cssText =
      'all: initial; position: fixed; inset: 0; width: 0; height: 0; pointer-events: none; z-index: 2147483640;';
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
      .layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483630;
        display: none;
      }
      .ruler-mask {
        position: fixed;
        left: 0;
        right: 0;
        pointer-events: none;
        background: rgba(15, 23, 21, 0.22);
        z-index: 2147483635;
        display: none;
      }
      .ruler-band {
        position: fixed;
        left: 0;
        right: 0;
        pointer-events: none;
        z-index: 2147483636;
        border-top: 2px solid rgba(47, 111, 106, 0.65);
        border-bottom: 2px solid rgba(47, 111, 106, 0.65);
        display: none;
      }
      .timer-pill {
        position: fixed;
        z-index: 2147483641;
        pointer-events: auto;
        display: none;
        align-items: center;
        gap: 8px;
        padding: 7px 11px;
        border-radius: 999px;
        background: rgba(247, 245, 238, 0.94);
        color: #1f2b27;
        border: 1px solid rgba(47, 111, 106, 0.28);
        box-shadow: 0 8px 24px rgba(15, 26, 22, 0.14);
        backdrop-filter: blur(8px);
        font-size: 13px;
        line-height: 1;
        user-select: none;
        cursor: grab;
        transition: box-shadow 250ms ease, transform 200ms ease;
      }
      .timer-pill:active { cursor: grabbing; }
      .timer-pill.pulse {
        box-shadow: 0 0 0 6px rgba(47, 111, 106, 0.28), 0 8px 28px rgba(47, 111, 106, 0.28);
      }
      .timer-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #2f6f6a;
        flex-shrink: 0;
      }
      .timer-dot.break { background: #c58b4e; }
      .timer-mode {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #4f635c;
      }
      .timer-time {
        font-variant-numeric: tabular-nums;
        font-weight: 700;
        font-size: 14px;
        color: #18231f;
        min-width: 44px;
        text-align: center;
      }
      .timer-btn {
        border: none;
        background: rgba(47, 111, 106, 0.12);
        color: #1d4a46;
        border-radius: 999px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        line-height: 1.1;
      }
      .timer-btn:hover { background: rgba(47, 111, 106, 0.22); }
      .timer-btn.icon { padding: 4px 6px; }
      .timer-pill.collapsed .timer-details { display: none; }
      .timer-details { display: inline-flex; align-items: center; gap: 6px; }
    `;
    shadow.appendChild(style);

    const filterLayer = document.createElement('div');
    filterLayer.className = 'layer';
    shadow.appendChild(filterLayer);

    const warmLayer = document.createElement('div');
    warmLayer.className = 'layer';
    shadow.appendChild(warmLayer);

    const rulerTop = document.createElement('div');
    rulerTop.className = 'ruler-mask';
    shadow.appendChild(rulerTop);

    const rulerBand = document.createElement('div');
    rulerBand.className = 'ruler-band';
    shadow.appendChild(rulerBand);

    const rulerBottom = document.createElement('div');
    rulerBottom.className = 'ruler-mask';
    shadow.appendChild(rulerBottom);

    const pill = document.createElement('div');
    pill.className = 'timer-pill';
    pill.title = 'Drag to reposition focus timer';
    pill.innerHTML = `
      <span class="timer-dot"></span>
      <span class="timer-time">25:00</span>
      <span class="timer-details">
        <span class="timer-mode">Focus</span>
        <button class="timer-btn" data-act="toggle" type="button">Start</button>
        <button class="timer-btn icon" data-act="switch" type="button" title="Switch Focus / Break">⇄</button>
        <button class="timer-btn icon" data-act="reset" type="button" title="Reset timer">↺</button>
      </span>
      <button class="timer-btn icon" data-act="collapse" type="button" title="Compact view">−</button>
    `;

    pill.addEventListener('mousedown', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      this.dragging = true;
      const rect = pill.getBoundingClientRect();
      this.dragOffsetX = e.clientX - rect.left;
      this.dragOffsetY = e.clientY - rect.top;
    });

    pill.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('button');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'toggle') this.toggleTimer();
      if (act === 'reset') this.resetTimer();
      if (act === 'switch') this.switchTimerMode();
      if (act === 'collapse') {
        this.timerCollapsed = !this.timerCollapsed;
        pill.classList.toggle('collapsed', this.timerCollapsed);
        btn.textContent = this.timerCollapsed ? '+' : '−';
      }
    });

    shadow.appendChild(pill);

    this.host = host;
    this.filterLayer = filterLayer;
    this.warmLayer = warmLayer;
    this.rulerTop = rulerTop;
    this.rulerBand = rulerBand;
    this.rulerBottom = rulerBottom;
    this.timerPill = pill;
    this.timerTimeEl = pill.querySelector('.timer-time');
    this.timerLabelEl = pill.querySelector('.timer-mode');
    this.timerToggleBtn = pill.querySelector('[data-act="toggle"]');

    document.documentElement.appendChild(host);
    window.addEventListener('mousemove', this.boundMouseMove, { passive: true });
    window.addEventListener('keydown', this.boundKeyDown, { passive: true });
    window.addEventListener('mouseup', this.boundMouseUp);
  }

  apply(settings: ProfileSettings | null): void {
    if (!settings) {
      this.clear();
      return;
    }

    const needsFilter =
      settings.sensory.saturation !== 100 ||
      settings.sensory.brightness !== 100 ||
      settings.sensory.contrast !== 100;
    const needsWarm = settings.sensory.warmTint > 0;
    const needsRuler = settings.reading.readingRuler;
    const needsTimer = settings.timer.enabled;

    if (!needsFilter && !needsWarm && !needsRuler && !needsTimer) {
      this.clear();
      return;
    }

    this.ensureHost();

    // Visual filter overlay using backdrop-filter (keeps site position:fixed unbroken!)
    if (this.filterLayer) {
      if (needsFilter) {
        const sat = (settings.sensory.saturation / 100).toFixed(2);
        const bri = (settings.sensory.brightness / 100).toFixed(2);
        const con = (settings.sensory.contrast / 100).toFixed(2);
        this.filterLayer.style.display = 'block';
        this.filterLayer.style.backdropFilter = `saturate(${sat}) brightness(${bri}) contrast(${con})`;
        (this.filterLayer.style as any).webkitBackdropFilter = `saturate(${sat}) brightness(${bri}) contrast(${con})`;
      } else {
        this.filterLayer.style.display = 'none';
      }
    }

    // Warm blue-light tint overlay
    if (this.warmLayer) {
      if (needsWarm) {
        const alpha = (settings.sensory.warmTint / 100).toFixed(2);
        this.warmLayer.style.display = 'block';
        this.warmLayer.style.background = `rgba(255, 198, 128, ${alpha})`;
        this.warmLayer.style.mixBlendMode = 'multiply';
      } else {
        this.warmLayer.style.display = 'none';
      }
    }

    // Reading ruler
    this.updateRuler(settings.reading);

    // Focus Timer
    this.updateTimer(settings.timer);
  }

  private updateRuler(reading: ReadingSettings): void {
    this.rulerEnabled = reading.readingRuler;
    this.rulerHeight = reading.rulerHeight;

    if (!this.rulerTop || !this.rulerBand || !this.rulerBottom) return;
    if (!this.rulerEnabled) {
      this.rulerTop.style.display = 'none';
      this.rulerBand.style.display = 'none';
      this.rulerBottom.style.display = 'none';
      return;
    }

    const alpha = Math.max(0.08, Math.min(0.65, reading.rulerOpacity / 100));
    this.rulerTop.style.display = 'block';
    this.rulerBottom.style.display = 'block';
    this.rulerBand.style.display = 'block';
    this.rulerTop.style.background = `rgba(14, 22, 20, ${(alpha * 0.85).toFixed(2)})`;
    this.rulerBottom.style.background = `rgba(14, 22, 20, ${(alpha * 0.85).toFixed(2)})`;
    this.rulerBand.style.borderTopColor = reading.rulerTint;
    this.rulerBand.style.borderBottomColor = reading.rulerTint;
    this.rulerBand.style.background = `${reading.rulerTint}1a`;
    this.positionRuler(this.rulerY);
  }

  private positionRuler(centerY: number): void {
    if (!this.rulerTop || !this.rulerBand || !this.rulerBottom) return;
    const clampedY = Math.max(0, Math.min(window.innerHeight, centerY));
    const half = this.rulerHeight / 2;
    const topEnd = Math.max(0, clampedY - half);
    const bandEnd = Math.min(window.innerHeight, topEnd + this.rulerHeight);

    this.rulerTop.style.top = '0px';
    this.rulerTop.style.height = `${topEnd}px`;

    this.rulerBand.style.top = `${topEnd}px`;
    this.rulerBand.style.height = `${Math.max(0, bandEnd - topEnd)}px`;

    this.rulerBottom.style.top = `${bandEnd}px`;
    this.rulerBottom.style.bottom = '0px';
  }

  private updateTimer(timer: FocusTimerSettings): void {
    const prev = this.timerSettings;
    this.timerSettings = timer;

    if (!this.timerPill) return;
    if (!timer.enabled) {
      this.timerPill.style.display = 'none';
      this.stopTimerInterval();
      return;
    }

    if (
      !prev ||
      (!this.timerRunning &&
        (prev.focusMinutes !== timer.focusMinutes || prev.breakMinutes !== timer.breakMinutes))
    ) {
      this.timerRemainingSec =
        (this.timerMode === 'focus' ? timer.focusMinutes : timer.breakMinutes) * 60;
    }

    this.timerPill.style.display = 'inline-flex';
    if (!this.customPos) {
      this.timerPill.style.top = timer.position.startsWith('top') ? '18px' : 'auto';
      this.timerPill.style.bottom = timer.position.startsWith('bottom') ? '18px' : 'auto';
      this.timerPill.style.left = timer.position.endsWith('left') ? '18px' : 'auto';
      this.timerPill.style.right = timer.position.endsWith('right') ? '18px' : 'auto';
    }
    this.renderTimer();
  }

  toggleTimer(): void {
    if (!this.timerSettings?.enabled) return;
    if (this.timerRunning) {
      this.timerRunning = false;
      this.stopTimerInterval();
    } else {
      this.timerRunning = true;
      this.timerPill?.classList.remove('pulse');
      this.startTimerInterval();
    }
    this.renderTimer();
  }

  resetTimer(): void {
    if (!this.timerSettings) return;
    this.timerRunning = false;
    this.stopTimerInterval();
    this.timerPill?.classList.remove('pulse');
    this.timerRemainingSec =
      (this.timerMode === 'focus'
        ? this.timerSettings.focusMinutes
        : this.timerSettings.breakMinutes) * 60;
    this.renderTimer();
  }

  private switchTimerMode(): void {
    this.timerMode = this.timerMode === 'focus' ? 'break' : 'focus';
    this.resetTimer();
  }

  private startTimerInterval(): void {
    this.stopTimerInterval();
    this.timerInterval = window.setInterval(() => {
      if (this.timerRemainingSec > 0) {
        this.timerRemainingSec--;
        this.renderTimer();
        return;
      }
      // Completed session — gentle visual pulse (no jarring sound!)
      this.timerRunning = false;
      this.stopTimerInterval();
      if (this.timerSettings?.gentlePulse && this.timerPill) {
        this.timerPill.classList.add('pulse');
      }
      this.timerMode = this.timerMode === 'focus' ? 'break' : 'focus';
      if (this.timerSettings) {
        this.timerRemainingSec =
          (this.timerMode === 'focus'
            ? this.timerSettings.focusMinutes
            : this.timerSettings.breakMinutes) * 60;
      }
      this.renderTimer();
    }, 1000);
  }

  private stopTimerInterval(): void {
    if (this.timerInterval !== null) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private renderTimer(): void {
    if (!this.timerTimeEl || !this.timerLabelEl || !this.timerToggleBtn || !this.timerPill) {
      return;
    }
    const mins = Math.floor(this.timerRemainingSec / 60);
    const secs = this.timerRemainingSec % 60;
    this.timerTimeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.timerLabelEl.textContent = this.timerMode === 'focus' ? 'Focus' : 'Break';
    this.timerToggleBtn.textContent = this.timerRunning ? 'Pause' : 'Start';
    const dot = this.timerPill.querySelector('.timer-dot');
    if (dot) dot.classList.toggle('break', this.timerMode === 'break');
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.rulerEnabled) {
      this.rulerY = e.clientY;
      this.positionRuler(e.clientY);
    }
    if (this.dragging && this.timerPill) {
      const x = Math.max(8, Math.min(window.innerWidth - 180, e.clientX - this.dragOffsetX));
      const y = Math.max(8, Math.min(window.innerHeight - 48, e.clientY - this.dragOffsetY));
      this.customPos = { x, y };
      this.timerPill.style.left = `${x}px`;
      this.timerPill.style.top = `${y}px`;
      this.timerPill.style.right = 'auto';
      this.timerPill.style.bottom = 'auto';
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.rulerEnabled) return;
    if (e.altKey && e.key === 'ArrowDown') {
      this.rulerY += 26;
      this.positionRuler(this.rulerY);
    } else if (e.altKey && e.key === 'ArrowUp') {
      this.rulerY -= 26;
      this.positionRuler(this.rulerY);
    }
  }

  private handleDragEnd(): void {
    this.dragging = false;
  }

  clear(): void {
    this.stopTimerInterval();
    this.timerRunning = false;
    this.rulerEnabled = false;
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.filterLayer = null;
      this.warmLayer = null;
      this.rulerTop = null;
      this.rulerBand = null;
      this.rulerBottom = null;
      this.timerPill = null;
    }
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
  }
}
