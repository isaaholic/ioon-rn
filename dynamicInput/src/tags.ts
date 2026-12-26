export type TagRules = {
  separators: readonly string[];
  allowDuplicates: boolean;
  maxItems?: number;
  validate?: (tag: string, tags: readonly string[]) => boolean;
};

export type ReadResult = {
  /** Tags to add, in the order they were typed. */
  added: string[];
  /** Text that stays in the input. */
  rest: string;
};

function split(text: string, separators: readonly string[]): string[] {
  let parts = [text];
  for (const separator of separators) {
    if (separator !== '') {
      parts = parts.flatMap((part) => part.split(separator));
    }
  }
  return parts;
}

/**
 * Turns the text of the input into tags.
 *
 * With `finished: false` (the user is still typing) the part after the last
 * separator stays in the input. With `finished: true` (Enter or a paste) that
 * part becomes a tag too.
 *
 * A tag that fails `validate` or does not fit in `maxItems` stays in the input,
 * so the user can correct it. A duplicate is dropped: it is already in the list.
 */
export function readTags(
  text: string,
  tags: readonly string[],
  rules: TagRules,
  finished: boolean
): ReadResult {
  const parts = split(text, rules.separators);
  if (parts.length === 1 && !finished) {
    return { added: [], rest: text };
  }

  const unfinished = finished ? '' : (parts.pop() ?? '').trimStart();
  const added: string[] = [];
  const rejected: string[] = [];

  for (const part of parts) {
    const tag = part.trim();
    if (tag === '') {
      continue;
    }
    const current = [...tags, ...added];
    if (!rules.allowDuplicates && current.includes(tag)) {
      continue;
    }
    const isFull =
      rules.maxItems !== undefined && current.length >= rules.maxItems;
    if (isFull || (rules.validate && !rules.validate(tag, current))) {
      rejected.push(tag);
    } else {
      added.push(tag);
    }
  }

  const separator = rules.separators.find((item) => item !== '') ?? '';
  const joiner = separator.trim() === '' ? separator : `${separator} `;
  const rest = [...rejected, unfinished]
    .filter((part) => part !== '')
    .join(joiner);
  return { added, rest };
}

/** React keys that stay unique when the same tag is in the list twice. */
export function tagKeys(tags: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return tags.map((tag) => {
    const count = seen.get(tag) ?? 0;
    seen.set(tag, count + 1);
    return `${count}:${tag}`;
  });
}
