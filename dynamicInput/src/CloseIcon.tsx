import { StyleSheet, View } from 'react-native';
import type { ColorValue } from 'react-native';

type Props = {
  color: ColorValue;
  size: number;
};

const THICKNESS = 1.5;

export function CloseIcon({ color, size }: Props) {
  const bar = {
    left: (size - THICKNESS) / 2,
    height: size,
    backgroundColor: color,
  };
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.bar, styles.right, bar]} />
      <View style={[styles.bar, styles.left, bar]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, width: THICKNESS },
  right: { transform: [{ rotate: '45deg' }] },
  left: { transform: [{ rotate: '-45deg' }] },
});
