const fs = require('fs');
const path = require('path');
const { loadApp, requireApp, APP_PATH } = require('./setup/loadApp');

const CSS_PATH = path.join(path.dirname(APP_PATH), 'style.css');
const STORAGE_KEY = 'theme';

// ---------- helpers ----------

function mockPrefersDark(matches) {
  window.matchMedia = jest.fn((query) => ({
    matches: query.includes('prefers-color-scheme: dark') ? matches : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {}
  }));
}

function theme() {
  return document.documentElement.getAttribute('data-theme');
}

function toggle() {
  return document.getElementById('theme-toggle');
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  delete window.matchMedia;
});

afterEach(() => {
  jest.restoreAllMocks();
});

// ---------- CSS parsing (no dependencies, the stylesheet has no nested rules) ----------

function readCss() {
  return fs.readFileSync(CSS_PATH, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

function cssRules() {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  const css = readCss();
  while ((match = re.exec(css)) !== null) {
    rules.push({ selector: match[1].trim(), body: match[2] });
  }
  return rules;
}

const COLOUR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g;

function isThemeBlock(rule) {
  return /:root|\[data-theme/.test(rule.selector);
}

function themeBlock(name) {
  return cssRules().find((r) => r.selector.includes('[data-theme="' + name + '"]'));
}

function variables(rule) {
  const vars = {};
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let match;
  while ((match = re.exec(rule.body)) !== null) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    })
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- AC-1: the toggle button ----------

describe('AC-1: theme toggle button', () => {
  test('there is a button #theme-toggle inside the header', async () => {
    await loadApp();
    expect(toggle()).not.toBeNull();
    expect(toggle().tagName).toBe('BUTTON');
    expect(toggle().getAttribute('type')).toBe('button');
    expect(document.getElementById('app-header').contains(toggle())).toBe(true);
  });

  test('the label names the theme you will get, and follows the click', async () => {
    mockPrefersDark(false);
    await loadApp();
    expect(toggle().textContent.toLowerCase()).toContain('dark');
    toggle().click();
    expect(toggle().textContent.toLowerCase()).toContain('light');
    toggle().click();
    expect(toggle().textContent.toLowerCase()).toContain('dark');
  });

  test('each click switches data-theme between light and dark', async () => {
    mockPrefersDark(false);
    await loadApp();
    expect(theme()).toBe('light');
    toggle().click();
    expect(theme()).toBe('dark');
    toggle().click();
    expect(theme()).toBe('light');
  });
});

// ---------- AC-2: data-theme on <html> and CSS variables ----------

describe('AC-2: data-theme attribute and CSS variables', () => {
  test('data-theme on <html> is always exactly "light" or "dark" after load', async () => {
    await loadApp();
    expect(['light', 'dark']).toContain(theme());
  });

  test('style.css keeps every colour literal inside the theme variable blocks', () => {
    const offenders = cssRules()
      .filter((rule) => !isThemeBlock(rule))
      .filter((rule) => rule.body.match(COLOUR_LITERAL) !== null)
      .map((rule) => rule.selector);
    expect(offenders).toEqual([]);
  });

  test('the light and the dark block define the same variables', () => {
    const light = themeBlock('light');
    const dark = themeBlock('dark');
    expect(light).toBeDefined();
    expect(dark).toBeDefined();
    const lightNames = Object.keys(variables(light)).sort();
    const darkNames = Object.keys(variables(dark)).sort();
    expect(lightNames.length).toBeGreaterThan(5);
    expect(darkNames).toEqual(lightNames);
  });

  test('the chart rules take their colours from variables', () => {
    const rules = cssRules();
    const fillOf = (selector) => {
      const rule = rules.find((r) => r.selector === selector);
      expect(rule).toBeDefined();
      const match = rule.body.match(/fill\s*:\s*([^;]+);/);
      expect(match).not.toBeNull();
      return match[1].trim();
    };
    ['.chart-svg .bar', '.chart-svg .bar.warn', '.chart-svg .bar-label', '.chart-svg .bar-value'].forEach(
      (selector) => expect(fillOf(selector)).toMatch(/^var\(--[\w-]+\)$/)
    );
  });

  test('app.js contains no colour literal', () => {
    const source = fs.readFileSync(APP_PATH, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(source.match(COLOUR_LITERAL)).toBeNull();
  });

  test('the dark theme keeps text, bars and labels readable (WCAG contrast)', () => {
    const v = variables(themeBlock('dark'));
    const text = [
      ['--text', '--bg'],
      ['--text', '--surface'],
      ['--muted', '--surface'],
      ['--bar-label', '--surface'],
      ['--bar-value', '--surface'],
      ['--heading', '--surface'],
      ['--error', '--bg'],
      ['--due-text', '--due-bg'],
      ['--accent-text', '--accent']
    ];
    text.forEach(([fg, bg]) => {
      expect([fg, bg, contrast(v[fg], v[bg]) >= 4.5]).toEqual([fg, bg, true]);
    });
    ['--bar', '--bar-warn'].forEach((bar) => {
      expect([bar, contrast(v[bar], v['--surface']) >= 3]).toEqual([bar, true]);
    });
  });
});

// ---------- AC-3: persistence in localStorage ----------

describe('AC-3: the choice is persisted and restored', () => {
  test('clicking stores the new theme in localStorage', async () => {
    mockPrefersDark(false);
    await loadApp();
    toggle().click();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('dark');
    toggle().click();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('light');
  });

  test('a stored theme is restored on load, with a coherent label', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark');
    mockPrefersDark(false);
    await loadApp();
    expect(theme()).toBe('dark');
    expect(toggle().textContent.toLowerCase()).toContain('light');
  });

  test('a stored choice wins over the OS setting', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'light');
    mockPrefersDark(true);
    await loadApp();
    expect(theme()).toBe('light');
  });

  test('an invalid stored value is ignored', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'purple');
    mockPrefersDark(false);
    await loadApp();
    expect(theme()).toBe('light');
  });

  test('the app still works when localStorage throws', async () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    mockPrefersDark(false);
    await loadApp();
    expect(theme()).toBe('light');
    expect(() => toggle().click()).not.toThrow();
    expect(theme()).toBe('dark');
  });
});

// ---------- Default theme: follow the OS, light as fallback ----------

describe('default theme when nothing is stored', () => {
  test('follows the OS: dark when the system prefers dark', async () => {
    mockPrefersDark(true);
    await loadApp();
    expect(theme()).toBe('dark');
  });

  test('follows the OS: light when the system prefers light', async () => {
    mockPrefersDark(false);
    await loadApp();
    expect(theme()).toBe('light');
  });

  test('falls back to light when matchMedia is not available', async () => {
    await loadApp();
    expect(theme()).toBe('light');
  });

  test('the OS setting is only read on load, nothing is stored until the user clicks', async () => {
    mockPrefersDark(true);
    await loadApp();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

// ---------- resolveTheme (pure) ----------

describe('resolveTheme', () => {
  test('a valid stored value wins', () => {
    const { resolveTheme } = requireApp();
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
  });

  test('anything else follows the OS preference', () => {
    const { resolveTheme } = requireApp();
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
    expect(resolveTheme('nope', true)).toBe('dark');
    expect(resolveTheme(undefined, false)).toBe('light');
  });
});
