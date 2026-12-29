import { findSuggestions } from '../suggest';

const find = (all: string[], text: string, hidden: string[] = [], limit = 10) =>
  findSuggestions(all, text, hidden, limit);

describe('findSuggestions', () => {
  test('puts the ones that start with the text first', () => {
    expect(find(['React Native', 'native', 'Node'], 'nat')).toEqual([
      'native',
      'React Native',
    ]);
  });

  test('case and accents do not count', () => {
    expect(find(['İsmayıllı', 'Şəki', 'Café', 'ISTANBUL'], 'is')).toEqual([
      'İsmayıllı',
      'ISTANBUL',
    ]);
    expect(find(['İsmayıllı'], 'ismayilli')).toEqual(['İsmayıllı']);
    expect(find(['Café'], 'CAFE')).toEqual(['Café']);
    expect(find(['cafe'], 'é')).toEqual(['cafe']);
  });

  test('nothing for empty text', () => {
    expect(find(['a'], '')).toEqual([]);
    expect(find(['a'], '  ')).toEqual([]);
  });

  test('leaves out hidden and equal ones, and stops at the limit', () => {
    expect(find(['a1', 'a2', 'a2', 'a3', 'a4'], 'a', ['a1'], 2)).toEqual([
      'a2',
      'a3',
    ]);
  });
});
