export const utmKeys = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
] as const;

export type Utm = Partial<Record<(typeof utmKeys)[number], string>>;

const MAX_LENGTH = 200;

/**
 * Picks the UTM values out of a query string or a submitted form. Ignores every other
 * key, skips blanks and trims long values, because anyone can edit a URL.
 */
export function readUtm(source: URLSearchParams | FormData): Utm {
  const utm: Utm = {};
  for (const key of utmKeys) {
    const value = source.get(key);
    const text = typeof value === 'string' ? value.trim().slice(0, MAX_LENGTH) : '';
    if (text) utm[key] = text;
  }
  return utm;
}
