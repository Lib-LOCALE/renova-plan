import { describe, expect, it } from 'vitest';
import { fmtFeet, fmtLen, parseLen } from '../src/lib/model/estimate';

describe('pieds et pouces', () => {
  it('écrit une longueur au demi-pouce', () => {
    expect(fmtFeet(3.2)).toBe(`10' 6"`);
    expect(fmtFeet(0.0254 * 11.9)).toBe(`1' 0"`);
    expect(fmtFeet(0.1)).toBe('4"');
    expect(fmtFeet(0.0254 * 6.5)).toBe('6½"');
    expect(fmtFeet(0)).toBe('0"');
    expect(fmtFeet(-0.3048)).toBe(`-1' 0"`);
    expect(fmtLen(0.9144, 'ft')).toBe(`3' 0"`);
  });
  it('lit ce qu’on tape, sous toutes ses formes', () => {
    const inches = (s: string) => +(parseLen(s, 'ft')! / 0.0254).toFixed(3);
    expect(inches('10')).toBe(120);
    expect(inches('10.5')).toBe(126);
    expect(inches(`10'6`)).toBe(126);
    expect(inches(`10’ 6 1/2"`)).toBe(126.5);
    expect(inches(`10' 1/2"`)).toBe(120.5);
    expect(inches('6"')).toBe(6);
    expect(inches(`-1' 0"`)).toBe(-12);
    for (const bad of ['', 'abc', `10' x`, '1/0"', '10 6']) expect(parseLen(bad, 'ft')).toBeUndefined();
  });
  it('relit ce qu’il écrit', () => {
    for (let i = 0; i < 400; i++) expect(parseLen(fmtFeet(i * 0.0127), 'ft')).toBeCloseTo(i * 0.0127, 6);
  });
  it('garde mètres et centimètres', () => {
    expect(parseLen('3,2')).toBe(3.2);
    expect(parseLen('320', 'cm')).toBe(3.2);
    expect(parseLen('x')).toBeUndefined();
  });
});
