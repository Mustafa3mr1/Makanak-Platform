import { describe, expect, it } from 'vitest';
import { normalizeCityName, resolveCityOption } from './cityNames';
import type { CityOptionDto } from '@/shared/api/types';

const cities: CityOptionDto[] = [{
  value: 'Sheikh Zayed',
  canonicalKey: 'sheikh-zayed',
  englishName: 'Sheikh Zayed',
  arabicName: 'الشيخ زايد',
  aliases: ['Sheikh Zayed City', 'مدينة الشيخ زايد'],
  isKnown: true,
}];

describe('city name normalization', () => {
  it('normalizes Arabic forms, diacritics, punctuation, and Arabic digits', () => {
    expect(normalizeCityName(' ٦ أُكْتُوبَر، ')).toBe('6 اكتوبر');
    expect(normalizeCityName('الشيخـ زايد')).toBe('الشيخ زايد');
  });

  it('resolves English and Arabic spellings to the same dictionary item', () => {
    expect(resolveCityOption('Sheikh-Zayed City', cities)).toBe(cities[0]);
    expect(resolveCityOption('الشيخ زايد', cities)).toBe(cities[0]);
  });
});
