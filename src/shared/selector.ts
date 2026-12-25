const DYNAMIC_CLASS_RE =
  /^(css-|sc-|jss|Mui|chakra-|emotion-|_|[a-f0-9]{8,}|.*__[A-Za-z0-9]{5,}|.*-[0-9]{4,}|active|selected|hover|focus|open|closed|visible|hidden|is-|has-)/i;

const DYNAMIC_ID_RE = /(:|\d{4,}|^[a-f0-9-]{16,}$|^react-|^radix-|^headlessui-)/i;

function escapeIdent(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function isUnique(selector: string): boolean {
  try {
    return document.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

export function generateSelector(el: Element): string {
  if (!(el instanceof Element)) return '';

  // 1. Stable ID
  if (el.id && !DYNAMIC_ID_RE.test(el.id)) {
    const sel = `#${escapeIdent(el.id)}`;
    if (isUnique(sel)) return sel;
  }

  // 2. Semantic attributes (data-testid, aria-label, role)
  const testId = el.getAttribute('data-testid') || el.getAttribute('data-test');
  if (testId && testId.length < 64) {
    const attrName = el.hasAttribute('data-testid') ? 'data-testid' : 'data-test';
    const sel = `[${attrName}="${testId.replace(/"/g, '\\"')}"]`;
    if (isUnique(sel)) return sel;
  }

  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.length > 0 && ariaLabel.length < 48) {
    const sel = `${el.tagName.toLowerCase()}[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`;
    if (isUnique(sel)) return sel;
  }

  // 3. Build concise path walking upward
  const segments: string[] = [];
  let node: Element | null = el;
  let depth = 0;

  while (node && node.tagName.toLowerCase() !== 'html' && depth < 6) {
    const tag = node.tagName.toLowerCase();

    if (node.id && !DYNAMIC_ID_RE.test(node.id)) {
      segments.unshift(`#${escapeIdent(node.id)}`);
      const candidate = segments.join(' > ');
      if (isUnique(candidate)) return candidate;
    }

    let part = tag;
    const stableClasses = Array.from(node.classList)
      .filter((c) => c.length > 2 && c.length < 36 && !DYNAMIC_CLASS_RE.test(c))
      .slice(0, 2);

    if (stableClasses.length > 0) {
      part += stableClasses.map((c) => `.${escapeIdent(c)}`).join('');
    }

    const parent: Element | null = node.parentElement;
    if (parent) {
      const currentTag = node.tagName;
      const sameTagSiblings = Array.from(parent.children).filter(
        (child: Element) => child.tagName === currentTag,
      );
      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(node) + 1;
        part += `:nth-of-type(${index})`;
      }
    }

    segments.unshift(part);
    const candidate = segments.join(' > ');
    if (isUnique(candidate)) return candidate;

    node = parent;
    depth++;
  }

  return segments.join(' > ');
}

export function describeElement(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  const aria = el.getAttribute('aria-label');

  if (aria) {
    return `${tag} “${aria.slice(0, 28)}${aria.length > 28 ? '…' : ''}”`;
  }
  if (tag === 'aside' || role === 'complementary') return 'Sidebar / Aside';
  if (tag === 'nav' || role === 'navigation') return 'Navigation bar';
  if (tag === 'header' || role === 'banner') return 'Header / Banner';
  if (tag === 'footer' || role === 'contentinfo') return 'Footer';
  if (tag === 'main' || role === 'main') return 'Main content';
  if (tag === 'article') return 'Article block';
  if (tag === 'section') {
    const h = el.querySelector('h1, h2, h3');
    const txt = h?.textContent?.trim();
    if (txt) return `Section “${txt.slice(0, 24)}${txt.length > 24 ? '…' : ''}”`;
    return 'Section block';
  }
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (text.length > 0 && text.length <= 26) {
    return `${tag} “${text}”`;
  }
  if (text.length > 26) {
    return `${tag} “${text.slice(0, 24)}…”`;
  }
  if (el.id) return `${tag}#${el.id.slice(0, 20)}`;
  return `<${tag}> element`;
}
