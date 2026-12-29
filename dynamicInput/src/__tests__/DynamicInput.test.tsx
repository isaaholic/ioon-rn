import { createRef, useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import DynamicInput from '..';
import type { DynamicInputProps, DynamicInputRef } from '..';

let mockScheme: 'light' | 'dark' = 'light';
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => mockScheme,
}));

type Options = Partial<DynamicInputProps> & { initial?: string[] };

const onChange = jest.fn();

function Form({ initial = [], ...props }: Options) {
  const [tags, setTags] = useState(initial);
  return (
    <DynamicInput
      testID="input"
      {...props}
      value={tags}
      onChange={(next) => {
        onChange(next);
        setTags(next);
      }}
    />
  );
}

const input = () => screen.getByTestId('input');
const type = async (text: string) => {
  await fireEvent.changeText(input(), text);
};
const press = async (key: string) => {
  await fireEvent(input(), 'keyPress', { nativeEvent: { key } });
};
const submit = async () => {
  await fireEvent(input(), 'submitEditing', { nativeEvent: { text: '' } });
};

const wait = async (ms: number) => {
  await act(async () => jest.advanceTimersByTime(ms));
};

beforeEach(() => {
  jest.useFakeTimers();
  onChange.mockClear();
  mockScheme = 'light';
});

describe('adding', () => {
  test('Enter adds the text and empties the input', async () => {
    await render(<Form />);
    await type(' alma ');
    await submit();
    expect(onChange.mock.calls).toEqual([[['alma']]]);
    expect(input().props.value).toBe('');
  });

  test('Enter with only spaces adds nothing', async () => {
    await render(<Form />);
    await type('   ');
    await submit();
    expect(onChange).not.toHaveBeenCalled();
    expect(input().props.value).toBe('');
  });

  test('a comma typed after the text adds a tag', async () => {
    await render(<Form initial={['nar']} />);
    await type('a');
    await type('al');
    await type('al,');
    expect(onChange).toHaveBeenLastCalledWith(['nar', 'al']);
    expect(input().props.value).toBe('');
  });

  test('pasting a list adds every item', async () => {
    await render(<Form />);
    await type('a, b, c');
    expect(onChange.mock.calls).toEqual([[['a', 'b', 'c']]]);
    expect(input().props.value).toBe('');
  });

  test('a refused tag stays in the input', async () => {
    await render(<Form validate={(tag) => tag.length > 2} />);
    await type('ab');
    await submit();
    expect(onChange).not.toHaveBeenCalled();
    expect(input().props.value).toBe('ab');
  });

  test('Enter keeps the keyboard open', async () => {
    await render(<Form />);
    expect(input().props.submitBehavior).toBe('submit');
  });
});

describe('onReject', () => {
  const onReject = jest.fn();
  beforeEach(() => onReject.mockClear());

  test('says why a tag was not added', async () => {
    await render(
      <Form
        initial={['alma']}
        maxItems={2}
        validate={(tag) => tag.length > 2}
        onReject={onReject}
      />
    );
    await type('alma,');
    await type('ab,');
    await type('');
    await type('nar,');
    await type('heyva,');
    expect(onReject.mock.calls).toEqual([
      ['alma', 'duplicate'],
      ['ab', 'invalid'],
      ['heyva', 'full'],
    ]);
    expect(onChange.mock.calls).toEqual([[['alma', 'nar']]]);
  });

  test('a paste reports only the refused tags, after onChange', async () => {
    onReject.mockImplementation(() =>
      expect(onChange).toHaveBeenCalledTimes(1)
    );
    await render(
      <Form validate={(tag) => tag.includes('@')} onReject={onReject} />
    );
    await type('a@x.az, foo, b@x.az');
    expect(onReject.mock.calls).toEqual([['foo', 'invalid']]);
    onReject.mockReset();
  });

  test('typing on does not report the waiting tags again, Enter does', async () => {
    await render(<Form validate={() => false} onReject={onReject} />);
    await type('a, b');
    expect(onReject).toHaveBeenCalledTimes(2);
    expect(input().props.value).toBe('a, b');
    onReject.mockClear();

    await type('a, bc');
    await type('a, bcd');
    expect(onReject).not.toHaveBeenCalled();

    await submit();
    expect(onReject.mock.calls).toEqual([
      ['a', 'invalid'],
      ['bcd', 'invalid'],
    ]);
  });
});

describe('suggestions', () => {
  const fruit = ['Alma', 'Şaftalı', 'Nar', 'Albalı', 'Bakı, AZ'];
  const shown = () =>
    screen
      .queryAllByRole('button')
      .filter((button) => !button.props.accessibilityLabel)
      .map((button) => within(button).getByText(/./).props.children);

  test('show while typing, without the tags already added', async () => {
    await render(<Form initial={['Nar']} suggestions={fruit} />);
    expect(shown()).toEqual([]);
    await type('al');
    expect(shown()).toEqual(['Alma', 'Albalı', 'Şaftalı']);
    await type('na');
    expect(shown()).toEqual([]);
    await type('');
    expect(shown()).toEqual([]);
  });

  test('a tap adds the whole suggestion and empties the input', async () => {
    await render(<Form initial={['Nar']} suggestions={fruit} />);
    await type('bak');
    await fireEvent.press(screen.getByText('Bakı, AZ'));
    expect(onChange.mock.calls).toEqual([[['Nar', 'Bakı, AZ']]]);
    expect(input().props.value).toBe('');
    expect(shown()).toEqual([]);

    // The next Backspace is for the tag, not for the text that is gone.
    await press('Backspace');
    expect(onChange).toHaveBeenLastCalledWith(['Nar']);
  });

  test('Enter adds the typed text and not a suggestion', async () => {
    await render(<Form suggestions={fruit} />);
    await type('al');
    await submit();
    expect(onChange.mock.calls).toEqual([[['al']]]);
  });

  test('a suggestion that validate refuses leaves the text alone', async () => {
    const onReject = jest.fn();
    await render(
      <Form suggestions={fruit} validate={() => false} onReject={onReject} />
    );
    await type('nar');
    await fireEvent.press(screen.getByText('Nar'));
    expect(onReject.mock.calls).toEqual([['Nar', 'invalid']]);
    expect(onChange).not.toHaveBeenCalled();
    expect(input().props.value).toBe('nar');
  });

  test('none when the list is full or read only', async () => {
    const { rerender } = await render(
      <Form initial={['Nar']} maxItems={1} suggestions={fruit} />
    );
    await type('al');
    expect(shown()).toEqual([]);
    await rerender(<Form maxItems={2} suggestions={fruit} />);
    expect(shown()).toHaveLength(3);
    await rerender(<Form editable={false} suggestions={fruit} />);
    expect(shown()).toEqual([]);
  });

  test('may arrive later without a new input', async () => {
    const onUnmount = jest.fn();
    const Probe = () => {
      useEffect(() => onUnmount, []);
      return null;
    };
    const renderItem = () => <Probe />;
    const { rerender } = await render(
      <Form initial={['Nar']} renderItem={renderItem} />
    );
    await type('al');
    await rerender(
      <Form initial={['Nar']} renderItem={renderItem} suggestions={fruit} />
    );
    expect(shown()).toHaveLength(3);
    expect(input().props.value).toBe('al');
    expect(onUnmount).not.toHaveBeenCalled();
  });

  test('takes styles', async () => {
    await render(
      <Form
        suggestions={fruit}
        suggestionStyle={{ borderColor: 'red' }}
        suggestionTextStyle={{ color: 'blue' }}
      />
    );
    await type('nar');
    const text = screen.getByText('Nar');
    expect(StyleSheet.flatten(text.props.style).color).toBe('blue');
    expect(
      StyleSheet.flatten(screen.getByRole('button').props.style).borderColor
    ).toBe('red');
  });
});

describe('removing', () => {
  test('the button removes only its own tag', async () => {
    await render(<Form allowDuplicates initial={['alma', 'nar', 'alma']} />);
    await fireEvent.press(screen.getAllByLabelText('Remove alma')[0]!);
    expect(onChange.mock.calls).toEqual([[['nar', 'alma']]]);
  });

  test('Backspace in an empty input removes the last tag', async () => {
    await render(<Form initial={['alma', 'nar']} />);
    await press('Backspace');
    await press('Backspace');
    await press('Backspace');
    expect(onChange.mock.calls).toEqual([[['alma']], [[]]]);
  });

  test('iOS order: the Backspace that empties the input keeps the tags', async () => {
    await render(<Form initial={['alma']} />);
    await type('x');
    await press('Backspace');
    await type('');
    expect(onChange).not.toHaveBeenCalled();
    await press('Backspace');
    expect(onChange.mock.calls).toEqual([[[]]]);
  });

  test('Android order: the Backspace that empties the input keeps the tags', async () => {
    await render(<Form initial={['alma']} />);
    await type('x');
    await type('');
    await press('Backspace');
    expect(onChange).not.toHaveBeenCalled();
    await press('Backspace');
    expect(onChange.mock.calls).toEqual([[[]]]);
  });

  test('read only: no buttons and no Backspace', async () => {
    await render(<Form editable={false} initial={['alma']} />);
    expect(screen.queryByRole('button')).toBeNull();
    await press('Backspace');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('look and access', () => {
  test.each([
    ['light', '#1A1A1A'],
    ['dark', '#FFFFFF'],
  ] as const)('follows the %s system theme', async (scheme, color) => {
    mockScheme = scheme;
    await render(<Form initial={['alma']} />);
    expect(StyleSheet.flatten(screen.getByText('alma').props.style).color).toBe(
      color
    );
  });

  test('accepts arrays of styles', async () => {
    await render(
      <Form
        initial={['alma']}
        chipTextStyle={[{ color: 'red' }, { fontSize: 20 }]}
        inputStyle={[{ color: 'blue' }]}
      />
    );
    expect(StyleSheet.flatten(screen.getByText('alma').props.style)).toMatchObject(
      { color: 'red', fontSize: 20 }
    );
    expect(StyleSheet.flatten(input().props.style).color).toBe('blue');
  });

  test('renderItem replaces the chip and can remove it', async () => {
    await render(
      <Form
        layout="wrap"
        initial={['alma', 'nar']}
        renderItem={({ tag, index, remove }) => (
          <Text onPress={remove}>{`${index}-${tag}`}</Text>
        )}
      />
    );
    await fireEvent.press(screen.getByText('0-alma'));
    expect(onChange.mock.calls).toEqual([[['nar']]]);
  });

  test('passes TextInput props and events on', async () => {
    const onChangeText = jest.fn();
    const onSubmitEditing = jest.fn();
    await render(
      <Form
        placeholder="Tag"
        autoCapitalize="none"
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
      />
    );
    expect(screen.getByPlaceholderText('Tag').props.autoCapitalize).toBe('none');
    await type('a');
    await submit();
    expect(onChangeText).toHaveBeenCalledWith('a');
    expect(onSubmitEditing).toHaveBeenCalledTimes(1);
  });

  test('ref.clear empties the text and keeps the tags', async () => {
    const ref = createRef<DynamicInputRef>();
    const change = jest.fn();
    await render(
      <DynamicInput ref={ref} testID="input" value={['alma']} onChange={change} />
    );
    await type('x');
    await act(async () => ref.current?.clear());
    expect(input().props.value).toBe('');
    expect(screen.getByText('alma')).toBeTruthy();
    expect(change).not.toHaveBeenCalled();
  });
});

describe('animation', () => {
  /** The chip, also when it is fading out. */
  const chip = (tag: string) =>
    screen.queryByText(tag, { includeHiddenElements: true })?.parent ?? null;
  const look = (tag: string) => StyleSheet.flatten(chip(tag)!.props.style);
  const setWidth = async (tag: string, width: number) => {
    await fireEvent(chip(tag)!, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height: 36 } },
    });
  };
  const removeTag = async (tag: string) => {
    await fireEvent.press(screen.getByLabelText(`Remove ${tag}`));
  };

  test('a new tag fades in, the first ones are there at once', async () => {
    await render(<Form initial={['alma']} />);
    expect(look('alma').opacity).toBeUndefined();
    await type('nar,');
    expect(look('nar')).toMatchObject({
      opacity: 0,
      transform: [{ scale: 0.8 }],
    });
    await wait(75);
    expect(look('nar').opacity).toBeGreaterThan(0.5);
    expect(look('nar').opacity).toBeLessThan(1);
    await wait(100);
    expect(look('nar')).toMatchObject({ opacity: 1, transform: [{ scale: 1 }] });
  });

  test('a removed tag leaves the value at once and the screen later', async () => {
    await render(<Form initial={['alma', 'nar']} chipStyle={{ margin: 3 }} />);
    await setWidth('alma', 80);
    await removeTag('alma');
    expect(onChange.mock.calls).toEqual([[['nar']]]);

    // Hidden for a screen reader and for the queries of a test.
    expect(screen.queryByText('alma')).toBeNull();
    expect(look('alma')).toMatchObject({ marginEnd: 3, pointerEvents: 'none' });

    await wait(75);
    expect(look('alma').marginEnd).toBeLessThan(-20);
    expect(look('alma').opacity).toBeLessThan(0.5);

    // Just before the end: its width, its margin and the gap are taken away.
    await wait(74);
    expect(look('alma').marginEnd).toBeCloseTo(-(3 + 80 + 8), 0);
    await wait(10);
    expect(chip('alma')).toBeNull();
    expect(chip('nar')).not.toBeNull();
  });

  test('holding Backspace removes one tag after another', async () => {
    await render(<Form initial={['a', 'b', 'c']} />);
    for (let i = 0; i < 4; i++) {
      await press('Backspace');
      await wait(30);
    }
    expect(onChange.mock.calls).toEqual([[['a', 'b']], [['a']], [[]]]);
    await wait(200);
    expect([chip('a'), chip('b'), chip('c')]).toEqual([null, null, null]);
  });

  test('a tag can come back while it fades out', async () => {
    await render(<Form initial={['alma']} />);
    await removeTag('alma');
    await wait(50);
    await type('alma,');
    expect(screen.getAllByText('alma')).toHaveLength(1);
    await wait(200);
    expect(
      screen.getAllByText('alma', { includeHiddenElements: true })
    ).toHaveLength(1);
  });

  test('keeps the opacity and transform of chipStyle', async () => {
    await render(
      <Form chipStyle={{ opacity: 0.6, transform: [{ rotate: '3deg' }] }} />
    );
    await type('alma,');
    await wait(200);
    expect(look('alma')).toMatchObject({
      opacity: 0.6,
      transform: [{ rotate: '3deg' }, { scale: 1 }],
    });
  });

  const expectNoAnimation = async () => {
    await type('nar,');
    expect(look('nar').opacity).toBeUndefined();
    await removeTag('alma');
    expect(chip('alma')).toBeNull();
  };

  test('animated={false} turns it off', async () => {
    await render(<Form animated={false} initial={['alma']} />);
    await expectNoAnimation();
  });

  test('off when the system asks for less motion', async () => {
    jest
      .mocked(AccessibilityInfo.isReduceMotionEnabled)
      .mockResolvedValueOnce(true);
    await render(<Form initial={['alma']} />);
    await expectNoAnimation();
  });

  test('works with the empty mocks of older React Native versions', async () => {
    const nothing = undefined as never;
    jest
      .mocked(AccessibilityInfo.isReduceMotionEnabled)
      .mockReturnValueOnce(nothing);
    jest
      .mocked(AccessibilityInfo.addEventListener)
      .mockReturnValueOnce(nothing);
    const { unmount } = await render(<Form initial={['alma']} />);
    expect(screen.getByText('alma')).toBeTruthy();
    await unmount();
  });

  test('a renderItem chip is removed at once', async () => {
    await render(
      <Form
        initial={['alma']}
        renderItem={({ tag, remove }) => <Text onPress={remove}>{tag}</Text>}
      />
    );
    await fireEvent.press(screen.getByText('alma'));
    expect(
      screen.queryByText('alma', { includeHiddenElements: true })
    ).toBeNull();
  });
});
