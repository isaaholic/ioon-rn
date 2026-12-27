export type TagItem = {
  id: number;
  tag: string;
  /** Added after the first render, so the chip fades in. */
  enters: boolean;
  /** No longer in `value`. Stays on the screen until its chip has faded out. */
  leaving: boolean;
};

export type TagList = {
  items: readonly TagItem[];
  nextId: number;
  /** Where the user last removed a tag. Tells equal tags apart. */
  removedIndex?: number;
};

export function createList(tags: readonly string[]): TagList {
  return {
    items: tags.map((tag, id) => ({ id, tag, enters: false, leaving: false })),
    nextId: tags.length,
  };
}

/** The list for new tags. Returns the same object when nothing changed. */
export function updateList(
  list: TagList,
  tags: readonly string[],
  animated: boolean
): TagList {
  const shown = list.items.filter((item) => !item.leaving);
  const isSame =
    shown.length === tags.length &&
    shown.every((item, index) => item.tag === tags[index]);
  if (isSame && (animated || shown.length === list.items.length)) {
    return list;
  }

  const unused = withoutRemoved(shown, tags, list.removedIndex);
  let nextId = list.nextId;
  const items = tags.map((tag): TagItem => {
    const found = unused.findIndex((item) => item.tag === tag);
    const [item] = found >= 0 ? unused.splice(found, 1) : [];
    return item ?? { id: nextId++, tag, enters: animated, leaving: false };
  });
  if (!animated) {
    return { items, nextId };
  }

  // A leaving chip keeps its place after the chip that was before it.
  const kept = new Set(items.map((item) => item.id));
  let place = 0;
  for (const item of list.items) {
    if (kept.has(item.id)) {
      place = items.findIndex(({ id }) => id === item.id) + 1;
    } else {
      items.splice(place, 0, item.leaving ? item : { ...item, leaving: true });
      place += 1;
    }
  }
  return { items, nextId };
}

/**
 * The items that may still be in `tags`. Removing the first of two equal tags
 * leaves the same text as removing the second, so the index has to decide.
 */
function withoutRemoved(
  items: readonly TagItem[],
  tags: readonly string[],
  removedIndex: number | undefined
): TagItem[] {
  const rest = items.filter((_, index) => index !== removedIndex);
  const isRemoval =
    rest.length === tags.length &&
    rest.every((item, index) => item.tag === tags[index]);
  return isRemoval ? rest : [...items];
}
