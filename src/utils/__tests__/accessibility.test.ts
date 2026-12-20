import {
  parseColor,
  relativeLuminance,
  getContrastRatio,
  meetsContrastAA,
  meetsContrastAAA,
} from '../../hooks/useAccessibility';

describe('accessibility colour helpers', () => {
  test('parseColor handles hex, rgb, rgba and named colours', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#000')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColor('#ff000080')).toMatchObject({ r: 255, g: 0, b: 0 });
    expect(parseColor('#ff000080')!.a).toBeCloseTo(0.502, 2);
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor('rgba(255, 0, 0, 0.5)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    expect(parseColor('rgba(255, 0, 0, 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    expect(parseColor('white')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('black')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColor('not-a-colour')).toBeNull();
    expect(parseColor('')).toBeNull();
    expect(parseColor('#12')).toBeNull();
    expect(parseColor(null as unknown as string)).toBeNull();
  });

  test('relativeLuminance follows WCAG thresholds', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 1 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1, 5);
    const mid = relativeLuminance({ r: 119, g: 119, b: 119, a: 1 });
    expect(mid).toBeGreaterThan(0.1);
    expect(mid).toBeLessThan(0.3);
  });

  test('getContrastRatio computes WCAG ratios', () => {
    expect(getContrastRatio('#000000', '#ffffff')).toBe(21);
    expect(getContrastRatio('#ffffff', '#000000')).toBe(21);
    expect(getContrastRatio('#ffffff', '#ffffff')).toBe(1);
    expect(getContrastRatio('#777777', '#ffffff')).toBe(4.48);
    expect(getContrastRatio('#767676', '#ffffff')).toBe(4.54);
    expect(getContrastRatio('invalid', '#ffffff')).toBe(0);
    expect(getContrastRatio('#ffffff', 'invalid')).toBe(0);
    const translucent = getContrastRatio('rgba(0,0,0,0.5)', '#ffffff');
    expect(translucent).toBeGreaterThan(1);
    expect(translucent).toBeLessThan(21);
  });

  test('meetsContrastAA and AAA use correct thresholds', () => {
    expect(meetsContrastAA('#000000', '#ffffff')).toBe(true);
    expect(meetsContrastAA('#777777', '#ffffff')).toBe(false);
    expect(meetsContrastAA('#777777', '#ffffff', true)).toBe(true);
    expect(meetsContrastAA('#cccccc', '#ffffff')).toBe(false);
    expect(meetsContrastAAA('#000000', '#ffffff')).toBe(true);
    expect(meetsContrastAAA('#777777', '#ffffff', true)).toBe(false);
  });
});
