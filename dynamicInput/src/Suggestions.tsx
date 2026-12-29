import { useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { Theme } from './theme';

type SuggestionsProps = {
  items: readonly string[];
  /** The text they were found for. The row scrolls back when it changes. */
  text: string;
  onPick: (tag: string) => void;
  theme: Theme;
  style: StyleProp<ViewStyle>;
  textStyle: StyleProp<TextStyle>;
};

const HIT_SLOP = { top: 4, bottom: 4 };

/** The row of suggestions below the input. */
export function Suggestions({
  items,
  text,
  onPick,
  theme,
  style,
  textStyle,
}: SuggestionsProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [text]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.content}
    >
      {items.map((tag) => (
        <TouchableOpacity
          key={tag}
          accessibilityRole="button"
          hitSlop={HIT_SLOP}
          onPress={() => onPick(tag)}
          style={[styles.item, { borderColor: theme.chip }, style]}
        >
          <Text
            numberOfLines={1}
            style={[styles.text, { color: theme.text }, textStyle]}
          >
            {tag}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // A horizontal ScrollView takes all the free height by default.
  row: { width: '100%', flexGrow: 0, flexShrink: 0, marginTop: 8 },
  content: { gap: 8 },
  item: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 10,
  },
  text: { fontSize: 15 },
});
