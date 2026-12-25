const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'INPUT',
  'SELECT',
  'OPTION',
  'CODE',
  'PRE',
  'KBD',
  'SAMP',
  'SVG',
  'MATH',
  'BUTTON',
  'HEAD',
  'TITLE',
  'META',
  'LINK',
  'CANVAS',
  'VIDEO',
  'AUDIO',
]);

const WRAPPER_ATTR = 'data-nd-bionic-wrap';
const WORD_RE = /([A-Za-zÀ-ÖØ-öø-ÿ]{2,})/g;

export class BionicReader {
  private active = false;
  private strength = 45;
  private observer: MutationObserver | null = null;
  private pendingTimer: number | null = null;
  private appliedCount = 0;

  getAppliedCount(): number {
    return this.appliedCount;
  }

  apply(enabled: boolean, strength: number): void {
    const normalizedStrength = Math.max(25, Math.min(65, strength));

    if (!enabled) {
      if (this.active) this.restore();
      return;
    }

    if (this.active && this.strength === normalizedStrength) {
      return;
    }

    if (this.active && this.strength !== normalizedStrength) {
      this.restore();
    }

    this.active = true;
    this.strength = normalizedStrength;
    this.appliedCount = 0;

    if (document.body) {
      this.processSubtree(document.body);
    }
    this.startObserver();
  }

  restore(): void {
    this.active = false;
    this.stopObserver();

    const wrappers = document.querySelectorAll(`[${WRAPPER_ATTR}="1"]`);
    for (const wrapper of wrappers) {
      const text = wrapper.textContent ?? '';
      wrapper.replaceWith(document.createTextNode(text));
    }
    this.appliedCount = 0;
  }

  private shouldSkipElement(el: Element | null): boolean {
    let curr: Element | null = el;
    while (curr) {
      if (SKIP_TAGS.has(curr.tagName)) return true;
      if (curr.hasAttribute(WRAPPER_ATTR)) return true;
      if (curr.id === 'nd-overlay-host' || curr.id === 'nd-inspector-host') return true;
      if (curr.getAttribute('contenteditable') === 'true') return true;
      if (curr.getAttribute('role') === 'textbox') return true;
      const cls = curr.className;
      if (typeof cls === 'string' && /\b(monaco|CodeMirror|cm-content|nd-b|nd-r)\b/.test(cls)) {
        return true;
      }
      curr = curr.parentElement;
    }
    return false;
  }

  private processSubtree(root: Node): void {
    if (!this.active || !root) return;
    if (root instanceof Element && this.shouldSkipElement(root)) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const val = node.nodeValue;
        if (!val || val.trim().length < 2) return NodeFilter.FILTER_REJECT;
        if (!WORD_RE.test(val)) return NodeFilter.FILTER_REJECT;
        WORD_RE.lastIndex = 0;
        if (this.shouldSkipElement(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const targets: Text[] = [];
    let current: Node | null;
    // Cap batch slightly on ultra-huge pages to keep scrolling silky smooth
    while ((current = walker.nextNode()) && targets.length < 4000) {
      targets.push(current as Text);
    }

    for (const textNode of targets) {
      this.transformTextNode(textNode);
    }
  }

  private transformTextNode(textNode: Text): void {
    const raw = textNode.nodeValue;
    if (!raw || !textNode.parentNode) return;

    const wrapper = document.createElement('span');
    wrapper.setAttribute(WRAPPER_ATTR, '1');
    let lastIndex = 0;
    let changed = false;

    raw.replace(WORD_RE, (word, _g1, offset: number) => {
      if (offset > lastIndex) {
        wrapper.appendChild(document.createTextNode(raw.slice(lastIndex, offset)));
      }
      const boldLen = Math.max(1, Math.ceil((word.length * this.strength) / 100));
      const b = document.createElement('b');
      b.className = 'nd-b';
      b.textContent = word.slice(0, boldLen);
      wrapper.appendChild(b);

      if (boldLen < word.length) {
        const rest = document.createElement('span');
        rest.className = 'nd-r';
        rest.textContent = word.slice(boldLen);
        wrapper.appendChild(rest);
      }

      lastIndex = offset + word.length;
      changed = true;
      return word;
    });

    if (!changed) return;
    if (lastIndex < raw.length) {
      wrapper.appendChild(document.createTextNode(raw.slice(lastIndex)));
    }

    textNode.parentNode.replaceChild(wrapper, textNode);
    this.appliedCount++;
  }

  private startObserver(): void {
    this.stopObserver();
    if (!document.body) return;

    this.observer = new MutationObserver((mutations) => {
      if (!this.active) return;
      const added: Node[] = [];
      for (const m of mutations) {
        for (const n of m.addedNodes) {
          if (n instanceof Element && n.hasAttribute(WRAPPER_ATTR)) continue;
          if (n instanceof Element && (n.id === 'nd-overlay-host' || n.id === 'nd-inspector-host')) {
            continue;
          }
          added.push(n);
        }
      }
      if (added.length === 0) return;
      if (this.pendingTimer !== null) window.clearTimeout(this.pendingTimer);
      this.pendingTimer = window.setTimeout(() => {
        this.pendingTimer = null;
        if (!this.active) return;
        for (const n of added) {
          if (n.isConnected) this.processSubtree(n);
        }
      }, 280);
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private stopObserver(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.pendingTimer !== null) {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
  }
}
