import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

const DURATION = 150;
const SMALL = 0.8;

type ChipProps = {
  enters: boolean;
  leaving: boolean;
  /** The space between chips, which closes together with this one. */
  gap: number;
  onLeft: () => void;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** The box of a chip. Fades in, fades out, and lets the next chips close up. */
export function Chip({
  enters,
  leaving,
  gap,
  onLeft,
  style,
  children,
}: ChipProps) {
  const own = StyleSheet.flatten(style) ?? {};
  const [visible] = useState(() => new Animated.Value(enters ? 0 : 1));
  const [marginEnd] = useState(() => new Animated.Value(0));
  const width = useRef(0);

  useEffect(() => {
    if (!enters && !leaving) {
      return;
    }
    const animate = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, {
        toValue,
        duration: DURATION,
        easing: Easing.out(Easing.quad),
        // The native driver cannot move margins.
        useNativeDriver: false,
      });

    if (!leaving) {
      const entering = animate(visible, 1);
      entering.start();
      return () => entering.stop();
    }

    // A negative margin takes the chip's space away and leaves its size alone,
    // so its text is not cut while the next chips slide over it.
    marginEnd.setValue(margin(own, 'End', 'Right'));
    const space = margin(own, 'Start', 'Left') + width.current + gap;
    const out = Animated.parallel([
      animate(visible, 0),
      animate(marginEnd, -space),
    ]);
    out.start(({ finished }) => {
      if (finished) {
        onLeft();
      }
    });
    return () => out.stop();
    // Only `leaving` starts an animation. The rest is read when it starts.
  }, [leaving]);

  const opacity = visible.interpolate({
    inputRange: [0, 1],
    outputRange: [0, typeof own.opacity === 'number' ? own.opacity : 1],
  });
  const scale = visible.interpolate({
    inputRange: [0, 1],
    outputRange: [SMALL, 1],
  });
  const transform = Array.isArray(own.transform) ? own.transform : [];

  return (
    <Animated.View
      aria-hidden={leaving}
      onLayout={(event) => {
        width.current = event.nativeEvent.layout.width;
      }}
      style={[
        style,
        (enters || leaving) && {
          opacity,
          transform: [...transform, { scale }],
        },
        leaving && { marginEnd, pointerEvents: 'none' },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function margin(
  style: ViewStyle,
  logical: 'Start' | 'End',
  physical: 'Left' | 'Right'
): number {
  const value =
    style[`margin${logical}`] ??
    style[`margin${physical}`] ??
    style.marginHorizontal ??
    style.margin;
  return typeof value === 'number' ? value : 0;
}
