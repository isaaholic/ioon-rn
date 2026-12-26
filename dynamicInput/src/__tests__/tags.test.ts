import { readTags, tagKeys } from '../tags';
import type { TagRules } from '../tags';

const rules: TagRules = { separators: [','], allowDuplicates: false };

describe('readTags', () => {
  test('leaves text without a separator alone while typing', () => {
    expect(readTags(' New Yo', [], rules, false)).toEqual({
      added: [],
      rest: ' New Yo',
    });
  });

  test('a typed separator ends the tag', () => {
    expect(readTags('alma,', [], rules, false)).toEqual({
      added: ['alma'],
      rest: '',
    });
  });

  test('a separator typed in the middle keeps the second part', () => {
    expect(readTags('alma, ar', [], rules, false)).toEqual({
      added: ['alma'],
      rest: 'ar',
    });
  });

  test('finished text becomes tags without empty ones', () => {
    expect(readTags(' a, b,, c ', [], rules, true)).toEqual({
      added: ['a', 'b', 'c'],
      rest: '',
    });
  });

  test('drops duplicates of the list and of the same text', () => {
    expect(readTags('a, b, b', ['a'], rules, true)).toEqual({
      added: ['b'],
      rest: '',
    });
    expect(
      readTags('a, a', ['a'], { ...rules, allowDuplicates: true }, true).added
    ).toEqual(['a', 'a']);
  });

  test('text over maxItems stays in the input', () => {
    expect(readTags('b, c, d', ['a'], { ...rules, maxItems: 2 }, true)).toEqual(
      { added: ['b'], rest: 'c, d' }
    );
  });

  test('an invalid tag stays in the input', () => {
    const validate = (tag: string) => tag.includes('@');
    expect(
      readTags('a@x.az, foo, b@x.az', [], { ...rules, validate }, true)
    ).toEqual({ added: ['a@x.az', 'b@x.az'], rest: 'foo' });
    expect(readTags('foo,', [], { ...rules, validate }, false)).toEqual({
      added: [],
      rest: 'foo',
    });
  });

  test('no separators: commas are normal text', () => {
    expect(readTags('Bakı, AZ', [], { ...rules, separators: [] }, true)).toEqual(
      { added: ['Bakı, AZ'], rest: '' }
    );
  });
});

test('tagKeys are unique for equal tags', () => {
  expect(new Set(tagKeys(['a', 'b', 'a'])).size).toBe(3);
});
