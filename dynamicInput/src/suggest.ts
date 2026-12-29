/** Case and accents do not count: "is" finds "İsmayıllı", "cafe" finds "Café". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i');
}

/**
 * The suggestions that contain the text, those that start with it first.
 * Leaves out equal ones and the ones in `hidden`.
 */
export function findSuggestions(
  suggestions: readonly string[],
  text: string,
  hidden: readonly string[],
  limit: number
): string[] {
  const query = fold(text.trim());
  if (query === '') {
    return [];
  }
  const starting = new Set<string>();
  const containing = new Set<string>();
  for (const suggestion of suggestions) {
    const place = fold(suggestion).indexOf(query);
    if (place >= 0 && !hidden.includes(suggestion)) {
      (place === 0 ? starting : containing).add(suggestion);
    }
  }
  return [...starting, ...containing].slice(0, limit);
}
