import React from 'react';
import { StyleSheet, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../store/themeStore';
import { AppIcon } from './AppIcon';

interface FABProps {
  onPress: () => void;
  label?: string; // Kept for backwards compatibility
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function FAB({ onPress, testID }: FABProps) {
  const theme = useTheme();
  const { colors, shadow, strokeWidth } = theme;

  // simple mount animation
  const scale = useSharedValue(0);
  React.useEffect(() => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  }, [scale]);

  const pressed = useSharedValue(0);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { scale: withTiming(pressed.value ? 0.9 : 1, { duration: 150 }) }
    ]
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      testID={testID}
      onPressIn={() => { pressed.value = 1; }}
      onPressOut={() => { pressed.value = 0; }}
      style={[
        styles.fabBase,
        {
          backgroundColor: colors.accent,
          borderColor: colors.accentDark,
          borderRadius: 99,
          borderCurve: 'continuous',
          ...shadow.soft,
          shadowColor: colors.shadow,
        },
        animStyle
      ]}
    >
      <AppIcon name="plus" size={24} color={colors.onAccent} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  fabBase: {
    width: 64,
    height: 64,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
