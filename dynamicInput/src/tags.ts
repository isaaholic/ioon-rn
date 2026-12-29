export type TagRules = {
  separators: readonly string[];
  allowDuplicates: boolean;
  maxItems?: number;
  validate?: (tag: string, tags: readonly string[]) => boolean;
};

/**
 * Why a tag was not added: it is already there, there are `maxItems` tags, or
 * `validate` returned `false`.
 */
export type RejectReason = 'duplicate' | 'full' | 'invalid';

export type ReadResult = {
  /** Tags to add, in the order they were typed. */
  added: string[];
  rejected: { tag: string; reason: RejectReason }[];
  /** Text that stays in the input. */
  rest: string;
};

export function split(text: string, separators: readonly string[]): string[] {
  let parts = [text];
  for (const separator of separators) {
    if (separator !== '') {
      parts = parts.flatMap((part) => part.split(separator));
    }
  }
  return parts;
}

/** Why the rules refuse a tag, or `undefined` when it can be added. */
export function findProblem(
  tag: string,
  tags: readonly string[],
  rules: TagRules
): RejectReason | undefined {
  if (!rules.allowDuplicates && tags.includes(tag)) {
    return 'duplicate';
  }
  if (rules.maxItems !== undefined && tags.length >= rules.maxItems) {
    return 'full';
  }
  return rules.validate && !rules.validate(tag, tags) ? 'invalid' : undefined;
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
    return { added: [], rejected: [], rest: text };
  }

  const unfinished = finished ? '' : (parts.pop() ?? '').trimStart();
  const added: string[] = [];
  const rejected: ReadResult['rejected'] = [];

  for (const part of parts) {
    const tag = part.trim();
    if (tag === '') {
      continue;
    }
    const reason = findProblem(tag, [...tags, ...added], rules);
    if (reason) {
      rejected.push({ tag, reason });
    } else {
      added.push(tag);
    }
  }

  const separator = rules.separators.find((item) => item !== '') ?? '';
  const joiner = separator.trim() === '' ? separator : `${separator} `;
  const kept = rejected
    .filter(({ reason }) => reason !== 'duplicate')
    .map(({ tag }) => tag);
  const rest = [...kept, unfinished].filter((part) => part !== '').join(joiner);
  return { added, rejected, rest };
}
