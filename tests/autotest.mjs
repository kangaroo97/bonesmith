#!/usr/bin/env node
/**
 * Bonesmith autotest — zero-dependency contract checks.
 *
 * Verifies, for every app/skeleton page:
 *   1. Exactly one <h1> per HTML page.
 *   2. All internal links and asset references resolve to existing files.
 *   3. No external URLs (http:// or https://) in HTML/CSS/JS.
 *   4. content.json parses and contains the required component keys.
 *   5. Theme token pairs meet WCAG AA contrast thresholds.
 *   6. Embedded JSON fallback in each page matches its content.json.
 *   7. Accessibility structure: lang attribute, skip link, landmarks
 *      (header/main/footer) on every page.
 *   8. skeleton.css and skeleton.js are byte-identical in all three
 *      site folders (the "verbatim" contract).
 *   9. Hardening guards present in skeleton.js (safeHref scheme
 *      allowlist, finite chart-value guard, sanitized form id slug).
 *      Behavioral proof lives in the property fuzzer (audit tooling);
 *      these static checks only prove the guards exist.
 *
 * Usage: node tests/autotest.mjs [--quiet]
 * Exit code 0 = all checks pass; 1 = at least one failure.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const QUIET = process.argv.includes('--quiet');
const SITE_DIRS = ['skeleton', 'app-haunted-house', 'app-toolkit-store'];
const REQUIRED_CONTENT_KEYS = ['site', 'nav', 'hero', 'footer'];
const REQUIRED_TOKENS = [
  '--color-bg',
  '--color-surface',
  '--color-text',
  '--color-muted',
  '--color-accent',
  '--color-accent-ink',
  '--color-border',
  '--color-focus',
];
// [foreground token, background token, minimum ratio]
const CONTRAST_PAIRS = [
  ['--color-text', '--color-bg', 4.5],
  ['--color-text', '--color-surface', 4.5],
  ['--color-muted', '--color-bg', 4.5],
  ['--color-muted', '--color-surface', 4.5],
  ['--color-accent-ink', '--color-accent', 4.5],
  ['--color-accent', '--color-bg', 3.0],
  ['--color-focus', '--color-bg', 3.0],
];

let failures = 0;
let checks = 0;

function fail(file, rule, detail) {
  failures++;
  console.error(`FAIL ${relative(ROOT, file)} [${rule}] ${detail}`);
}
function pass(file, rule) {
  checks++;
  if (!QUIET) console.log(`ok   ${relative(ROOT, file)} [${rule}]`);
}

function listFiles(dir, exts) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p, exts));
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}

// ---------- contrast helpers ----------
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
}
function luminance([r, g, b]) {
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(hexA, hexB) {
  const [l1, l2] = [luminance(hexToRgb(hexA)), luminance(hexToRgb(hexB))].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}
function parseTokens(css) {
  const tokens = {};
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g)) {
    tokens[m[1]] = m[2];
  }
  return tokens;
}

// ---------- per-site checks ----------
for (const site of SITE_DIRS) {
  const dir = join(ROOT, site);
  if (!existsSync(dir)) {
    fail(dir, 'exists', 'site directory missing');
    continue;
  }

  // content.json schema
  const contentPath = join(dir, 'content.json');
  let content = null;
  if (!existsSync(contentPath)) {
    fail(contentPath, 'content', 'content.json missing');
  } else {
    try {
      content = JSON.parse(readFileSync(contentPath, 'utf8'));
      for (const key of REQUIRED_CONTENT_KEYS) {
        if (!(key in content)) fail(contentPath, 'content', `missing key "${key}"`);
      }
      if (content) pass(contentPath, 'content');
    } catch (e) {
      fail(contentPath, 'content', `invalid JSON: ${e.message}`);
    }
  }

  // theme tokens + contrast
  const themePath = join(dir, 'theme.css');
  if (!existsSync(themePath)) {
    fail(themePath, 'theme', 'theme.css missing');
  } else {
    const themeFailuresBefore = failures;
    const tokens = parseTokens(readFileSync(themePath, 'utf8'));
    for (const t of REQUIRED_TOKENS) {
      if (!(t in tokens)) fail(themePath, 'theme', `missing token ${t}`);
    }
    for (const [fg, bg, min] of CONTRAST_PAIRS) {
      if (tokens[fg] && tokens[bg]) {
        const ratio = contrast(tokens[fg], tokens[bg]);
        if (ratio < min) {
          fail(themePath, 'contrast', `${fg} on ${bg} = ${ratio.toFixed(2)}:1 < ${min}:1`);
        }
      }
    }
    if (failures === themeFailuresBefore) pass(themePath, 'theme');
  }

  // HTML pages
  for (const htmlPath of listFiles(dir, ['.html'])) {
    const html = readFileSync(htmlPath, 'utf8');

    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    if (h1Count !== 1) fail(htmlPath, 'one-h1', `found ${h1Count} <h1> elements`);
    else pass(htmlPath, 'one-h1');

    // accessibility structure: lang, skip link, landmarks
    if (!/<html[^>]*\blang\s*=\s*"[^"]+"/i.test(html)) {
      fail(htmlPath, 'a11y-structure', 'missing lang attribute on <html>');
    } else if (!/<a[^>]*href\s*=\s*"#main"[^>]*>/i.test(html)) {
      fail(htmlPath, 'a11y-structure', 'missing skip link to #main');
    } else if (!/<header[\s>]/i.test(html) || !/<main[\s>]/i.test(html) || !/<footer[\s>]/i.test(html)) {
      fail(htmlPath, 'a11y-structure', 'missing header/main/footer landmark');
    } else {
      pass(htmlPath, 'a11y-structure');
    }

    // internal references resolve
    const linkFailuresBefore = failures;
    for (const m of html.matchAll(/(?:href|src)\s*=\s*"([^"]+)"/gi)) {
      const ref = m[1];
      if (/^(#|mailto:|tel:|data:|javascript:)/i.test(ref)) continue;
      if (/^https?:\/\//i.test(ref)) {
        fail(htmlPath, 'no-external', `external reference: ${ref}`);
        continue;
      }
      const target = resolve(dirname(htmlPath), ref.split('#')[0].split('?')[0]);
      if (!existsSync(target)) fail(htmlPath, 'links', `unresolved reference: ${ref}`);
    }
    if (failures === linkFailuresBefore) pass(htmlPath, 'links');

    // embedded JSON fallback matches content.json
    const embedded = html.match(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/i);
    if (!embedded) {
      fail(htmlPath, 'fallback', 'no embedded application/json block');
    } else if (content) {
      try {
        const embeddedData = JSON.parse(embedded[1]);
        const canon = (v) =>
          Array.isArray(v)
            ? v.map(canon)
            : v && typeof v === 'object'
              ? Object.fromEntries(
                  Object.keys(v)
                    .sort()
                    .map((k) => [k, canon(v[k])]),
                )
              : v;
        if (JSON.stringify(canon(embeddedData)) !== JSON.stringify(canon(content))) {
          fail(htmlPath, 'fallback', 'embedded JSON differs from content.json');
        } else pass(htmlPath, 'fallback');
      } catch (e) {
        fail(htmlPath, 'fallback', `embedded JSON invalid: ${e.message}`);
      }
    }
  }

  // no external URLs in CSS/JS
  for (const f of listFiles(dir, ['.css', '.js'])) {
    const src = readFileSync(f, 'utf8');
    if (/https?:\/\//.test(src)) fail(f, 'no-external', 'external URL found');
    else pass(f, 'no-external');
  }
}

// ---------- verbatim contract ----------
for (const file of ['skeleton.css', 'skeleton.js']) {
  const copies = SITE_DIRS.map((s) => join(ROOT, s, file));
  const contents = copies.map((p) => (existsSync(p) ? readFileSync(p, 'utf8') : null));
  if (contents.some((c) => c === null)) {
    fail(copies[0], 'verbatim', `${file} missing in at least one site folder`);
  } else if (contents.every((c) => c === contents[0])) {
    pass(copies[0], 'verbatim');
  } else {
    fail(copies[0], 'verbatim', `${file} differs between site folders`);
  }
}

// ---------- hardening guards (static presence) ----------
{
  const jsPath = join(ROOT, 'skeleton', 'skeleton.js');
  const js = readFileSync(jsPath, 'utf8');
  const guards = [
    ['safeHref', /function safeHref\(/, 'safeHref scheme allowlist missing'],
    ['chart-guard', /isFinite\(v\)/, 'finite chart-value guard missing'],
    ['id-slug', /\[\^a-zA-Z0-9_-\]/, 'sanitized form id slug missing'],
  ];
  for (const [rule, pattern, detail] of guards) {
    if (pattern.test(js)) pass(jsPath, rule);
    else fail(jsPath, rule, detail);
  }
}

// ---------- hardening: safeHref behavioral static analysis ----------
// Verifies that safeHref rejects dangerous schemes and allows safe ones.
// This is static analysis of the code; runtime verification is in the fuzzer.
{
  const jsPath = join(ROOT, 'skeleton', 'skeleton.js');
  const js = readFileSync(jsPath, 'utf8');

  // Extract the safeHref function body for analysis
  const safeHrefMatch = js.match(/function safeHref\([^)]*\)\s*\{[\s\S]*?\n\s*\}/);
  if (!safeHrefMatch) {
    fail(jsPath, 'safeHref-analysis', 'could not extract safeHref function for analysis');
  } else {
    const fnBody = safeHrefMatch[0];
    let sectionFailures = failures;

    // ---- REJECTED SCHEMES ----
    // safeHref must reject javascript:, data:, vbscript: schemes
    // Check for presence of rejection logic (returns '#' for disallowed)

    // The function should return '#' for disallowed schemes
    // Verify it has the fallback return '#' pattern
    if (!/return\s+['"]#['"]\s*;?/.test(fnBody)) {
      fail(jsPath, 'safeHref-reject', 'safeHref must return "#" for disallowed schemes');
    }

    // Verify the scheme allowlist does NOT include javascript:, data:, vbscript:
    // The allowed patterns are: #, /, ./, ../, https?:, mailto:, tel:, or simple path-like
    // Check that there's NO pattern that would match javascript:, data:, vbscript: schemes

    // The implementation uses an allowlist approach - verify it only allows safe patterns:
    // - starts with # (in-page anchor)
    // - starts with / (absolute path)
    // - starts with ./ or ../ (relative paths)
    // - matches ^https?:// (http/https)
    // - matches ^mailto: or ^tel:
    // - matches simple path-like strings [a-z0-9._~/-]+

    // Verify these safe patterns ARE present in the allowlist logic
    const safePatterns = [
      ['anchor', /charAt\(0\)\s*===\s*['"]#['"]/, 'must allow # anchor links'],
      ['absolute-path', /charAt\(0\)\s*===\s*['"]\/['"]/, 'must allow / absolute paths'],
      ['relative-path', /indexOf\(['"]\.\/['"]\)\s*===\s*0/, 'must allow ./ relative paths'],
      ['parent-path', /indexOf\(['"]\.\.\/['"]\)\s*===\s*0/, 'must allow ../ parent paths'],
      ['http-scheme', /\^https\?:\\\/\\\/\//, 'must allow http:// and https:// schemes'],
      ['mailto-scheme', /\^mailto:/, 'must allow mailto: scheme'],
      ['tel-scheme', /\^tel:/, 'must allow tel: scheme'],
    ];

    for (const [name, pattern, detail] of safePatterns) {
      if (!pattern.test(fnBody)) {
        fail(jsPath, 'safeHref-allow', `safeHref ${detail} (pattern: ${name})`);
      }
    }

    // Verify that DANGEROUS schemes are NOT explicitly allowed
    // The function should NOT have patterns that match javascript:, data:, vbscript:
    // Since it uses an allowlist, we verify there's no /^javascript:/i etc. in allowed patterns

    // Check for dangerous scheme patterns that should NOT be in allowlist
    const dangerousPatterns = [
      [/\^javascript:/i, 'javascript: scheme must NOT be in allowlist'],
      [/\^data:/i, 'data: scheme must NOT be in allowlist'],
      [/\^vbscript:/i, 'vbscript: scheme must NOT be in allowlist'],
    ];

    for (const [pattern, detail] of dangerousPatterns) {
      if (pattern.test(fnBody)) {
        fail(jsPath, 'safeHref-danger', `safeHref: ${detail}`);
      }
    }

    // Verify case-insensitive matching for schemes
    // The regex patterns should use 'i' flag for case-insensitivity
    // Look for /i after the https? pattern
    if (!/\^https\?:\\\/\\\/\/i/.test(fnBody)) {
      fail(jsPath, 'safeHref-case', 'http/https scheme check must be case-insensitive (use /i flag)');
    }

    // Verify non-string handling returns '#'
    if (!/typeof\s+href\s*!==\s*['"]string['"]\s*\|\|/.test(fnBody) && !/typeof\s+href\s*!==\s*['"]string['"]/.test(fnBody)) {
      // Alternative: check that non-string returns '#'
      if (!/typeof\s+.*!==\s*['"]string['"]/.test(fnBody)) {
        fail(jsPath, 'safeHref-nonstring', 'safeHref must check for non-string input and return "#"');
      }
    }

    // Verify trimming is applied
    if (!/\.trim\(\)/.test(fnBody)) {
      fail(jsPath, 'safeHref-trim', 'safeHref must trim input before processing');
    }

    if (failures === sectionFailures) {
      pass(jsPath, 'safeHref-analysis');
    }
  }
}

// ---------- hardening: chart bar value finite-number guard ----------
// Verifies that chart bar values are sanitized to finite, non-negative numbers.
{
  const jsPath = join(ROOT, 'skeleton', 'skeleton.js');
  const js = readFileSync(jsPath, 'utf8');

  // Extract renderChart function
  const chartMatch = js.match(/function renderChart\([^)]*\)\s*\{[\s\S]*?\n\s*\}\s*\n\s*function /);
  if (!chartMatch) {
    fail(jsPath, 'chart-analysis', 'could not extract renderChart function for analysis');
  } else {
    const fnBody = chartMatch[0];
    let sectionFailures = failures;

    // Must have a barValue helper or inline guard that uses isFinite
    // Check for: isFinite(v) or isFinite(Number(bar.value)) pattern
    if (!/isFinite\s*\(/.test(fnBody)) {
      fail(jsPath, 'chart-finite', 'chart must use isFinite() to validate bar values');
    }

    // Must check for positive values (> 0 or >= 0)
    if (!/> 0\b/.test(fnBody) && !/>= 0\b/.test(fnBody)) {
      fail(jsPath, 'chart-positive', 'chart must check for non-negative bar values');
    }

    // Must have a default/fallback value (typically 0)
    // Look for : 0 or ? 0 pattern after the isFinite check
    if (!/\?\s*0\b/.test(fnBody) && !/: 0\b/.test(fnBody)) {
      fail(jsPath, 'chart-default', 'chart must default invalid values to 0');
    }

    // maxVal must have a minimum (avoid division by zero)
    if (!/maxVal\s*<=?\s*0/.test(fnBody) && !/maxVal\s*=\s*1/.test(fnBody)) {
      fail(jsPath, 'chart-maxval', 'chart must ensure maxVal > 0 to avoid division by zero');
    }

    // barHeight must have minimum (avoid zero-height elements)
    if (!/Math\.max\s*\(\s*1\s*,/.test(fnBody) && !/barHeight\s*=\s*1/.test(fnBody)) {
      fail(jsPath, 'chart-minheight', 'chart must ensure barHeight >= 1 pixel');
    }

    // Values must be converted to Number
    if (!/Number\s*\(/.test(fnBody)) {
      fail(jsPath, 'chart-number', 'chart must convert bar values to Number type');
    }

    if (failures === sectionFailures) {
      pass(jsPath, 'chart-analysis');
    }
  }
}

// ---------- hardening: form field ID sanitization ----------
// Verifies that form field IDs are built from sanitized slugs.
{
  const jsPath = join(ROOT, 'skeleton', 'skeleton.js');
  const js = readFileSync(jsPath, 'utf8');

  // Extract renderForm function
  const formMatch = js.match(/function renderForm\([^)]*\)\s*\{[\s\S]*?\n\s*\}\s*\n\s*function /);
  if (!formMatch) {
    fail(jsPath, 'form-analysis', 'could not extract renderForm function for analysis');
  } else {
    const fnBody = formMatch[0];
    let sectionFailures = failures;

    // Must build fieldId from field name with prefix
    if (!/fieldId\s*=/.test(fnBody) && !/form-/.test(fnBody)) {
      fail(jsPath, 'form-id-var', 'form must build fieldId variable from field name');
    }

    // Must use a regex replacement to sanitize the slug
    // Pattern: replace(/[^a-zA-Z0-9_-]/g, '-') or similar
    if (!/replace\s*\(\s*\/\[\^a-zA-Z0-9_-\]\/g\s*,/.test(fnBody)) {
      fail(jsPath, 'form-slug-regex', 'form must sanitize field name with /[^a-zA-Z0-9_-]/g pattern');
    }

    // Must have fallback for missing/null name (use "field" as default)
    if (!/['"]field['"]/.test(fnBody) && !/\|\|\s*['"]field['"]/.test(fnBody)) {
      fail(jsPath, 'form-fallback', 'form must use "field" as fallback for missing field name');
    }

    // Must use String() conversion for safety
    if (!/String\s*\(/.test(fnBody)) {
      fail(jsPath, 'form-string', 'form must convert field name to String before processing');
    }

    // The ID must be used in both id attribute and label for attribute
    if (!/for="['"]?\+?\s*fieldId/.test(fnBody) && !/for\s*=\s*['"]\s*['"]?\s*\+\s*fieldId/.test(fnBody)) {
      // Alternative pattern check
      if (!/label\s+for/.test(fnBody)) {
        fail(jsPath, 'form-label-for', 'form must link label to input via for attribute');
      }
    }

    // Must escape the field name for the name attribute
    if (!/escapeHtml\s*\(\s*field\.name\s*\)/.test(fnBody)) {
      fail(jsPath, 'form-escape-name', 'form must escape field.name with escapeHtml');
    }

    if (failures === sectionFailures) {
      pass(jsPath, 'form-analysis');
    }
  }
}

// ---------- summary ----------
console.log(`\n${checks} checks passed, ${failures} failures`);
process.exit(failures === 0 ? 0 : 1);
