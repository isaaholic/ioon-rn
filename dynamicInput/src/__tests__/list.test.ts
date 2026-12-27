import { createList, updateList } from '../list';
import type { TagList } from '../list';

const look = (list: TagList) =>
  list.items.map(({ id, tag, leaving }) => `${id}${leaving ? '-' : ''}${tag}`);

describe('updateList', () => {
  test('returns the same list for the same tags', () => {
    const list = createList(['a', 'b']);
    expect(updateList(list, ['a', 'b'], true)).toBe(list);
  });

  test('only tags added later fade in', () => {
    const list = updateList(createList(['a']), ['a', 'b'], true);
    expect(list.items.map((item) => item.enters)).toEqual([false, true]);
  });

  test('a removed tag keeps its place while it leaves', () => {
    const first = updateList(createList(['a', 'b', 'c']), ['a', 'c'], true);
    expect(look(first)).toEqual(['0a', '1-b', '2c']);
    expect(updateList(first, ['a', 'c'], true)).toBe(first);

    const second = updateList(first, ['c', 'd'], true);
    expect(look(second)).toEqual(['0-a', '1-b', '2c', '3d']);
  });

  test('a tag added again while it leaves is a new one', () => {
    const list = updateList(createList(['a', 'b']), ['a'], true);
    expect(look(updateList(list, ['a', 'b'], true))).toEqual([
      '0a',
      '1-b',
      '2b',
    ]);
  });

  test('the index says which of two equal tags was removed', () => {
    const list = createList(['a', 'b', 'a', 'a']);
    const after = (removedIndex: number, tags: string[]) =>
      look(updateList({ ...list, removedIndex }, tags, true));
    expect(after(0, ['b', 'a', 'a'])).toEqual(['0-a', '1b', '2a', '3a']);
    expect(after(2, ['a', 'b', 'a'])).toEqual(['0a', '1b', '2-a', '3a']);
  });

  test('an index that does not fit the change is ignored', () => {
    const list = { ...createList(['a', 'b', 'c']), removedIndex: 0 };
    expect(look(updateList(list, ['a', 'b'], true))).toEqual([
      '0a',
      '1b',
      '2-c',
    ]);
  });

  test('new order from outside keeps the chips', () => {
    const list = createList(['a', 'b', 'c']);
    expect(look(updateList(list, ['c', 'a', 'b'], true))).toEqual([
      '2c',
      '0a',
      '1b',
    ]);
  });

  test('without animation nothing stays behind', () => {
    const leaving = updateList(createList(['a', 'b']), ['a'], true);
    expect(look(updateList(leaving, ['a'], false))).toEqual(['0a']);
    const added = updateList(createList(['a']), ['b'], false);
    expect(added.items).toEqual([
      { id: 1, tag: 'b', enters: false, leaving: false },
    ]);
  });
});
