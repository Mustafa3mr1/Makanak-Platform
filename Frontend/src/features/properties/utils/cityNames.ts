import type { CityOptionDto } from '@/shared/api/types';

export function normalizeCityName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0640]/g, '')
    .replace(/\p{M}/gu, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function resolveCityOption(
  value: string | undefined,
  options: readonly CityOptionDto[]
): CityOptionDto | undefined {
  if (!value) return undefined;
  const normalized = normalizeCityName(value);
  if (!normalized) return undefined;

  return options.find((city) =>
    [city.value, city.canonicalKey, city.englishName, city.arabicName, ...(city.aliases ?? [])]
      .some((candidate) => normalizeCityName(candidate) === normalized)
  );
}
