import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Whether the user asked the system for less motion. */
export function useReduceMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    // `?.` because the Jest setup of older React Native versions replaces these
    // functions with ones that return nothing.
    AccessibilityInfo.isReduceMotionEnabled()?.then((enabled) => {
      if (mounted) {
        setReduced(enabled);
      }
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced
    );
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return reduced;
}
