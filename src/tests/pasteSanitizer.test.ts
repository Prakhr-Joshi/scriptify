import { describe, expect, it } from 'vitest';
import { sanitizePastedHtml } from '../utils/pasteSanitizer';

describe('sanitizePastedHtml', () => {
  it('strips scripts and unsafe tags in fallback mode', () => {
    const unsafe = '<p>Hello <script>alert("xss")</script><strong>world</strong></p>';
    const clean = sanitizePastedHtml(unsafe);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('alert("xss")');
    expect(clean).toContain('Hello');
    expect(clean).toContain('world');
  });

  it('returns empty string for whitespace-only input', () => {
    expect(sanitizePastedHtml('   \n  ')).toBe('');
  });

  it('strips iframes, styles, svg, and event handler attributes', () => {
    const malicious =
      '<style>body{display:none}</style><iframe src="https://evil.test"></iframe><svg onload="alert(1)"></svg><p onclick="steal()">Safe text</p>';
    const clean = sanitizePastedHtml(malicious);
    expect(clean).not.toContain('iframe');
    expect(clean).not.toContain('style');
    expect(clean).not.toContain('svg');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onload');
    expect(clean).toContain('Safe text');
  });
});
