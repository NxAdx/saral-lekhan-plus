import React from 'react';
import { Pressable, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { actions, RichEditor } from 'react-native-pell-rich-editor';
import { useTheme } from '../../store/themeStore';

export interface SelectionRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface FloatingSelectionBarProps {
  selectionRect: SelectionRect | null;
  richTextRef: React.RefObject<RichEditor | null>;
}

const BAR_WIDTH = 168;

/**
 * Contextual inline formatting pill displayed when text is selected inside RichEditor.
 */
export function FloatingSelectionBar({ selectionRect, richTextRef }: FloatingSelectionBarProps) {
  const { width: windowWidth } = useWindowDimensions();
  const { colors, font, shadow } = useTheme();

  if (!selectionRect) return null;

  const top = selectionRect.top - 52 > 0
    ? selectionRect.top - 52
    : selectionRect.top + selectionRect.height + 10;
  const maxLeft = Math.max(12, windowWidth - BAR_WIDTH - 24);
  const left = Math.max(12, Math.min(selectionRect.left + selectionRect.width / 2 - BAR_WIDTH / 2, maxLeft));

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(160)}
      style={[
        styles.bar,
        {
          top,
          left,
          backgroundColor: colors.bgRaised,
          borderColor: colors.strokeDim,
          shadowColor: colors.shadow,
          ...shadow.gentle,
        },
      ]}
    >
      <Pressable
        style={styles.btn}
        accessibilityLabel="Bold"
        onPress={() => richTextRef.current?.sendAction(actions.setBold, 'result')}
      >
        <Text style={[styles.btnText, { fontFamily: font.sansBold, color: colors.ink }]}>B</Text>
      </Pressable>
      <Pressable
        style={styles.btn}
        accessibilityLabel="Italic"
        onPress={() => richTextRef.current?.sendAction(actions.setItalic, 'result')}
      >
        <Text style={[styles.btnText, { fontFamily: font.sans, fontStyle: 'italic', color: colors.ink }]}>I</Text>
      </Pressable>
      <Pressable
        style={styles.btn}
        accessibilityLabel="Underline"
        onPress={() => richTextRef.current?.sendAction(actions.setUnderline, 'result')}
      >
        <Text style={[styles.btnText, { fontFamily: font.sans, textDecorationLine: 'underline', color: colors.ink }]}>U</Text>
      </Pressable>
      <Pressable
        style={styles.btn}
        accessibilityLabel="Strikethrough"
        onPress={() => richTextRef.current?.sendAction(actions.setStrikethrough, 'result')}
      >
        <Text style={[styles.btnText, { fontFamily: font.sans, textDecorationLine: 'line-through', color: colors.ink }]}>S</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    flexDirection: 'row',
    borderRadius: 12,
    borderCurve: 'continuous',
    padding: 4,
    gap: 4,
    elevation: 6,
    borderWidth: 1,
    zIndex: 50,
  },
  btn: {
    minWidth: 36,
    minHeight: 36,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  btnText: {
    fontSize: 16,
  },
});
