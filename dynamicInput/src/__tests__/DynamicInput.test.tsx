import { createRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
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

beforeEach(() => {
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
