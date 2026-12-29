import {
  Fragment,
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import type {
  ColorValue,
  StyleProp,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { Chip } from './Chip';
import { CloseIcon } from './CloseIcon';
import { createList, updateList } from './list';
import { findSuggestions } from './suggest';
import { Suggestions } from './Suggestions';
import { findProblem, readTags, split } from './tags';
import type { RejectReason, TagRules } from './tags';
import { darkTheme, lightTheme } from './theme';
import { useReduceMotion } from './useReduceMotion';

export type RenderItemInfo = {
  tag: string;
  index: number;
  /** Removes this tag. */
  remove: () => void;
};

export type DynamicInputRef = {
  focus: () => void;
  blur: () => void;
  /** Clears the text being typed. The tags stay. */
  clear: () => void;
  isFocused: () => boolean;
};

type ManagedTextInputProps =
  | 'ref'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'style'
  | 'multiline'
  | 'numberOfLines'
  | 'blurOnSubmit'
  | 'submitBehavior';

export type DynamicInputProps = Omit<TextInputProps, ManagedTextInputProps> & {
  /** The tags. */
  value: readonly string[];
  /** Called with the complete new list when a tag is added or removed. */
  onChange: (tags: string[]) => void;
  /** `scroll` keeps one line, `wrap` continues on the next line. Default: `scroll`. */
  layout?: 'scroll' | 'wrap';
  /** Text that ends a tag. Default: `[',']`. Pass `[]` to allow commas in tags. */
  separators?: readonly string[];
  /** Default: `false`. */
  allowDuplicates?: boolean;
  /** The most tags the user can add. */
  maxItems?: number;
  /** Return `false` to refuse a tag. Its text stays in the input. */
  validate?: (tag: string, tags: readonly string[]) => boolean;
  /**
   * Called for each tag that is not added, so you can tell the user why. A tag
   * that is only waiting in the input is not reported again.
   */
  onReject?: (tag: string, reason: RejectReason) => void;
  /**
   * Tags to offer while the user types. The ones that contain the text show in
   * a row below the input, and a tap adds one.
   */
  suggestions?: readonly string[];
  /**
   * Tags fade in and out. Default: `true`. Off when the system asks for less
   * motion, and for chips drawn by `renderItem`.
   */
  animated?: boolean;
  /** Draws a tag in place of the default chip. */
  renderItem?: (info: RenderItemInfo) => ReactElement | null;
  /** Style of the container. */
  style?: StyleProp<ViewStyle>;
  chipStyle?: StyleProp<ViewStyle>;
  chipTextStyle?: StyleProp<TextStyle>;
  suggestionStyle?: StyleProp<ViewStyle>;
  suggestionTextStyle?: StyleProp<TextStyle>;
  inputStyle?: StyleProp<TextStyle>;
  closeIconColor?: ColorValue;
  /** Default: `12`. */
  closeIconSize?: number;
  /** What a screen reader says for the remove button. Default: `Remove <tag>`. */
  removeLabel?: (tag: string) => string;
};

// Enter must not close the keyboard. react-native-web only knows the older
// `blurOnSubmit`, which React Native itself has removed.
const KEEP_FOCUS =
  Platform.OS === 'web'
    ? { blurOnSubmit: false }
    : { submitBehavior: 'submit' as const };

const DEFAULT_SEPARATORS = [','];
const MAX_SUGGESTIONS = 10;
const SCROLL_GAP = 8;
const WRAP_GAP = 6;
const CLOSE_HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };
const defaultRemoveLabel = (tag: string) => `Remove ${tag}`;

export const DynamicInput = forwardRef<DynamicInputRef, DynamicInputProps>(
  function DynamicInput(
    {
      value,
      onChange,
      layout = 'scroll',
      separators = DEFAULT_SEPARATORS,
      allowDuplicates = false,
      maxItems,
      validate,
      onReject,
      suggestions,
      animated = true,
      renderItem,
      style,
      chipStyle,
      chipTextStyle,
      suggestionStyle,
      suggestionTextStyle,
      inputStyle,
      closeIconColor,
      closeIconSize = 12,
      removeLabel = defaultRemoveLabel,
      editable = true,
      onChangeText,
      onKeyPress,
      onSubmitEditing,
      ...inputProps
    },
    ref
  ) {
    const theme = useColorScheme() === 'dark' ? darkTheme : lightTheme;
    const [text, setText] = useState('');
    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const contentWidth = useRef(0);

    // `value` changes at once. The list also has the chips that still fade out.
    const reduceMotion = useReduceMotion();
    const [savedList, setList] = useState(() => createList(value));
    const list = updateList(
      savedList,
      value,
      animated && !reduceMotion && !renderItem
    );
    if (list !== savedList) {
      setList(list);
    }

    // The text as of the last event. State would be one render late when the
    // keyboard sends two events at once.
    const latestText = useRef('');

    // Backspace in an empty input removes the last tag, but the Backspace that
    // empties the input must not. iOS reports the key before the text change.
    // Android keyboards that compose text report it after, when the input
    // already looks empty, so that key press has to be ignored.
    const backspaceInText = useRef(false);
    const ignoreNextBackspace = useRef(false);

    const updateText = (next: string) => {
      latestText.current = next;
      setText(next);
    };

    useImperativeHandle(
      ref,
      () => ({
        focus: () => inputRef.current?.focus(),
        blur: () => inputRef.current?.blur(),
        clear: () => {
          latestText.current = '';
          setText('');
        },
        isFocused: () => inputRef.current?.isFocused() ?? false,
      }),
      []
    );

    const removeAt = (index: number) => {
      setList((current) => ({ ...current, removedIndex: index }));
      onChange(value.filter((_, i) => i !== index));
    };

    const rules: TagRules = {
      separators,
      allowDuplicates,
      maxItems,
      validate,
    };

    /** `waiting` are the refused tags that were in the input before. */
    const read = (
      next: string,
      finished: boolean,
      waiting: readonly string[] = []
    ) => {
      const { added, rejected, rest } = readTags(next, value, rules, finished);
      updateText(rest);
      if (added.length > 0) {
        onChange([...value, ...added]);
      }
      for (const { tag, reason } of rejected) {
        if (!waiting.includes(tag)) {
          onReject?.(tag, reason);
        }
      }
    };

    const pickSuggestion = (tag: string) => {
      const reason = findProblem(tag, value, rules);
      if (reason) {
        onReject?.(tag, reason);
      } else {
        updateText('');
        onChange([...value, tag]);
      }
      // A click on the web takes the focus away from the input.
      inputRef.current?.focus();
    };

    const handleChangeText: TextInputProps['onChangeText'] = (next) => {
      const previous = latestText.current;
      ignoreNextBackspace.current =
        next === '' && previous !== '' && !backspaceInText.current;
      backspaceInText.current = false;

      // More than one new character at once is a paste: "a, b, c" is three
      // tags, and nothing is left to finish typing.
      const pasted = next.length - previous.length > 1;
      const hasSeparator = separators.some(
        (separator) => separator !== '' && next.includes(separator)
      );
      const waiting = split(previous, separators)
        .slice(0, -1)
        .map((part) => part.trim());
      read(next, pasted && hasSeparator, waiting);
      onChangeText?.(next);
    };

    const handleKeyPress: TextInputProps['onKeyPress'] = (event) => {
      onKeyPress?.(event);
      const isBackspace = event.nativeEvent.key === 'Backspace';
      const ignored = ignoreNextBackspace.current;
      ignoreNextBackspace.current = false;
      backspaceInText.current = isBackspace && latestText.current !== '';

      if (
        isBackspace &&
        !ignored &&
        editable &&
        latestText.current === '' &&
        value.length > 0
      ) {
        removeAt(value.length - 1);
      }
    };

    const handleSubmitEditing: TextInputProps['onSubmitEditing'] = (event) => {
      if (latestText.current.trim() === '') {
        // The keyboard stays open after a tag, so Enter in an empty input is
        // the way to close it.
        updateText('');
        inputRef.current?.blur();
      } else {
        read(latestText.current, true);
      }
      onSubmitEditing?.(event);
    };

    const handleContentSizeChange = (width: number) => {
      const grew = width > contentWidth.current;
      contentWidth.current = width;
      if (grew && inputRef.current?.isFocused()) {
        scrollRef.current?.scrollToEnd({ animated: true });
      }
    };

    const wrapStyle = layout === 'wrap' ? StyleSheet.flatten(style) : undefined;
    const wrapGap = wrapStyle?.columnGap ?? wrapStyle?.gap ?? WRAP_GAP;
    const gap = layout === 'wrap' ? Number(wrapGap) || 0 : SCROLL_GAP;

    let shownCount = 0;
    const chips = list.items.map(({ id, tag, enters, leaving }) => {
      const index = leaving ? -1 : shownCount++;
      const remove = () => {
        if (!leaving) {
          removeAt(index);
        }
      };
      if (renderItem) {
        return (
          <Fragment key={id}>
            {renderItem({ tag, index, remove })}
          </Fragment>
        );
      }
      return (
        <Chip
          key={id}
          enters={enters}
          leaving={leaving}
          gap={gap}
          onLeft={() => {
            setList((current) => ({
              ...current,
              items: current.items.filter((item) => item.id !== id),
            }));
          }}
          style={[
            styles.chip,
            editable && styles.chipWithClose,
            { backgroundColor: theme.chip },
            chipStyle,
          ]}
        >
          <Text
            numberOfLines={1}
            style={[styles.chipText, { color: theme.text }, chipTextStyle]}
          >
            {tag}
          </Text>
          {editable && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={removeLabel(tag)}
              hitSlop={CLOSE_HIT_SLOP}
              onPress={remove}
              style={styles.close}
            >
              <CloseIcon
                color={closeIconColor ?? theme.closeIcon}
                size={closeIconSize}
              />
            </TouchableOpacity>
          )}
        </Chip>
      );
    });

    const input = (
      <TextInput
        placeholderTextColor={theme.placeholder}
        {...inputProps}
        ref={inputRef}
        value={text}
        editable={editable}
        {...KEEP_FOCUS}
        onChangeText={handleChangeText}
        onKeyPress={handleKeyPress}
        onSubmitEditing={handleSubmitEditing}
        style={[styles.input, { color: theme.text }, inputStyle]}
      />
    );

    const isFull = maxItems !== undefined && value.length >= maxItems;
    const found =
      suggestions && editable && !isFull
        ? findSuggestions(
            suggestions,
            text,
            allowDuplicates ? [] : value,
            MAX_SUGGESTIONS
          )
        : [];

    const box = (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.background },
          layout === 'wrap' && styles.wrap,
          style,
        ]}
      >
        {layout === 'wrap' ? (
          <>
            {chips}
            {input}
          </>
        ) : (
          <ScrollView
            ref={scrollRef}
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            onContentSizeChange={handleContentSizeChange}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
          >
            {chips}
            {input}
          </ScrollView>
        )}
      </View>
    );

    // Always a fragment: the input would lose the focus if it got a new parent
    // when the suggestions arrive.
    return (
      <>
        {box}
        {found.length > 0 && (
          <Suggestions
            items={found}
            text={text}
            onPick={pickSuggestion}
            theme={theme}
            style={suggestionStyle}
            textStyle={suggestionTextStyle}
          />
        )}
      </>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  wrap: { flexWrap: 'wrap', paddingVertical: 6, gap: WRAP_GAP },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, alignItems: 'center', gap: SCROLL_GAP },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  chipWithClose: { paddingRight: 4 },
  chipText: { flexShrink: 1, fontSize: 15 },
  close: {
    minWidth: 28,
    minHeight: 28,
    marginLeft: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flexGrow: 1,
    minWidth: 120,
    minHeight: 44,
    paddingVertical: 0,
    paddingHorizontal: 4,
    fontSize: 15,
  },
});
