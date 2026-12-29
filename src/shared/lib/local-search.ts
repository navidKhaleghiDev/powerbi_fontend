export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[\u200c\u200d\s]+/g, ' ')
    .trim();
}

export function searchLocalItems<T>(
  items: readonly T[],
  query: string,
  getText: (item: T) => string,
): T[] {
  const tokens = normalizeSearchText(query).split(' ').filter(Boolean);
  return items.filter((item) => {
    const text = normalizeSearchText(getText(item));
    return tokens.every((token) => text.includes(token));
  });
}
