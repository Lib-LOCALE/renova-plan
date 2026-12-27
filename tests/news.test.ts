import { describe, expect, it } from 'vitest';
import { EN } from '../src/lib/state/i18n-en';
import { isNewer, NEWS, unseenNews } from '../src/lib/state/news';

describe('nouveautés', () => {
  it('compare les versions nombre par nombre', () => {
    expect(isNewer('27.1.1', '26.12.30')).toBe(true);
    expect(isNewer('26.12.9', '26.12.15')).toBe(false);
    expect(isNewer('26.12.15.1', '26.12.15')).toBe(true);
    expect(isNewer('26.12.15', '26.12.15')).toBe(false);
  });
  it('ne montre que ce qui n’a pas été vu', () => {
    expect(unseenNews(null, false)).toEqual([]);
    expect(unseenNews(null, true)).toEqual(NEWS);
    expect(unseenNews('26.12.14', true).map((n) => n.version)).toEqual(NEWS.filter((n) => isNewer(n.version, '26.12.14')).map((n) => n.version));
    expect(unseenNews(NEWS[0].version, true)).toEqual([]);
  });
  it('va de la plus récente à la plus ancienne, traduite', () => {
    for (let i = 1; i < NEWS.length; i++) expect(isNewer(NEWS[i - 1].version, NEWS[i].version)).toBe(true);
    for (const n of NEWS) for (const k of [n.title, n.text, n.where]) expect(EN[k], k).toBeTruthy();
  });
});
