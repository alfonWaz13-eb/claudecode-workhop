const fs = require('fs');
const path = require('path');
const { loadApp, requireApp, readIndexHtml, createFakeApi, APP_PATH } = require('./setup/loadApp');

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

// Every initApp() adds a 'storage' listener to the shared jsdom window. Record them and remove
// them after each test, so a test only ever talks to the instance it started.
let storageListeners;

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  delete window.matchMedia;
  storageListeners = [];
  const addEventListener = window.addEventListener.bind(window);
  jest.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'storage') {
      storageListeners.push(listener);
    }
    return addEventListener(type, listener, options);
  });
});

afterEach(() => {
  storageListeners.forEach((listener) => window.removeEventListener('storage', listener));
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

// Properties that carry a colour. Outside the theme blocks their value must be var(...),
// inherit, currentColor or none (plus the lengths and line styles of shorthands like border).
const COLOUR_PROPS = new RegExp(
  '^(color|background(-color|-image)?|fill|stroke|outline(-color)?|border(-(top|right|bottom|left))?(-color)?' +
  '|box-shadow|text-shadow|text-decoration-color|caret-color|accent-color|column-rule(-color)?)$'
);

function nonVariableColourDeclarations(rule) {
  return rule.body
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .filter((d) => {
      const i = d.indexOf(':');
      const prop = d.slice(0, i).trim();
      const value = d.slice(i + 1).trim();
      if (!COLOUR_PROPS.test(prop)) {
        return false;
      }
      const rest = value
        .replace(/var\([^)]*\)/g, '')
        .replace(/\b(inherit|currentColor|none|solid|dashed|dotted|double|hidden|inset)\b/gi, '')
        .replace(/-?\d*\.?\d+(px|rem|em|%)?/g, '')
        .trim();
      return rest !== '';
    });
}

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

  test('the toggle stays hidden until app.js has set its label (class "ready")', async () => {
    document.body.innerHTML = '<button id="theme-toggle" class="theme-toggle" type="button">Dark theme</button>';
    expect(toggle().classList.contains('ready')).toBe(false);
    await loadApp();
    expect(toggle().classList.contains('ready')).toBe(true);
    const rule = cssRules().find((r) => r.selector === '.theme-toggle:not(.ready)');
    expect(rule).toBeDefined();
    expect(rule.body).toMatch(/visibility\s*:\s*hidden/);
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
      .filter((rule) => rule.body.match(COLOUR_LITERAL) !== null || nonVariableColourDeclarations(rule).length > 0)
      .map((rule) => rule.selector);
    expect(offenders).toEqual([]);
  });

  test('the colour check also catches named colours and accepts variable-based shorthands', () => {
    expect(nonVariableColourDeclarations({ body: 'background: white;' })).toHaveLength(1);
    expect(nonVariableColourDeclarations({ body: 'color: red; fill: blue;' })).toHaveLength(2);
    expect(nonVariableColourDeclarations({ body: 'border: 1px solid var(--border); fill: none;' })).toHaveLength(0);
    expect(nonVariableColourDeclarations({ body: 'border-collapse: collapse; border-radius: 4px;' })).toHaveLength(0);
    expect(nonVariableColourDeclarations({ body: 'box-shadow: 0 1px 2px black;' })).toHaveLength(1);
    expect(nonVariableColourDeclarations({ body: 'box-shadow: inset 0 1px 2px var(--border);' })).toHaveLength(0);
    expect(nonVariableColourDeclarations({ body: 'background-image: linear-gradient(red, blue);' })).toHaveLength(1);
    expect(nonVariableColourDeclarations({ body: 'background: url(x.png) no-repeat;' })).toHaveLength(1);
    expect(nonVariableColourDeclarations({ body: 'caret-color: red; accent-color: var(--accent);' })).toHaveLength(1);
  });

  test('the header keeps two children: the title block and one actions wrapper with form and toggle', async () => {
    await loadApp();
    const header = document.getElementById('app-header');
    expect(header.children).toHaveLength(2);
    const actions = header.querySelector('.header-actions');
    expect(actions).not.toBeNull();
    expect(actions.contains(document.getElementById('range-form'))).toBe(true);
    expect(actions.contains(toggle())).toBe(true);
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
      ['--accent-text', '--accent'],
      ['--accent-text', '--accent-hover']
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

describe('a page without the toggle', () => {
  test('the dashboard still loads and keeps its data-theme when #theme-toggle is missing', async () => {
    const body = readIndexHtml().match(/<body>([\s\S]*)<\/body>/)[1]
      .replace(/<script[^>]*><\/script>/g, '')
      .replace(/<button id="theme-toggle"[^>]*>[^<]*<\/button>/, '');
    document.body.innerHTML = body;
    expect(toggle()).toBeNull();

    const app = requireApp().initApp(document, createFakeApi().fetchImpl);
    await app.ready;

    expect(document.querySelector('#kpi-on-time .kpi-value').textContent).toBe('93.7%');
    expect(['light', 'dark']).toContain(theme());
  });
});

describe('other tabs and windows', () => {
  test('a theme change stored by another tab is applied here', async () => {
    mockPrefersDark(false);
    await loadApp();
    expect(theme()).toBe('light');
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: 'dark' }));
    expect(theme()).toBe('dark');
    expect(toggle().textContent.toLowerCase()).toContain('light');
  });

  test('storage events for other keys are ignored', async () => {
    mockPrefersDark(false);
    await loadApp();
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else', newValue: 'dark' }));
    expect(theme()).toBe('light');
  });
});

describe('no flash of the wrong theme (inline script in <head>)', () => {
  function headScriptSource() {
    const match = readIndexHtml().match(/<head>[\s\S]*?<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    return match[1];
  }

  function runHeadScript() {
    new Function(headScriptSource())();
  }

  test('uses the same storage key and theme names as app.js', () => {
    const appSource = fs.readFileSync(APP_PATH, 'utf8');
    const key = appSource.match(/var THEME_KEY = '([^']+)'/)[1];
    const names = appSource.match(/var THEMES = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
    expect(key).toBe(STORAGE_KEY);
    expect(names.sort()).toEqual(['dark', 'light']);
    const script = headScriptSource();
    expect(script).toContain("getItem('" + key + "')");
    names.forEach((name) => expect(script).toContain("'" + name + "'"));
  });

  test('applies a stored theme before app.js runs', () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark');
    runHeadScript();
    expect(theme()).toBe('dark');
  });

  test('ignores an invalid stored value and follows the OS, then light', () => {
    window.localStorage.setItem(STORAGE_KEY, 'purple');
    mockPrefersDark(true);
    runHeadScript();
    expect(theme()).toBe('dark');
    delete window.matchMedia;
    runHeadScript();
    expect(theme()).toBe('light');
  });

  test('survives a throwing localStorage', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    mockPrefersDark(false);
    expect(runHeadScript).not.toThrow();
    expect(theme()).toBe('light');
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
