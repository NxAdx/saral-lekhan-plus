import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppIcon } from './AppIcon';
import { useTheme } from '../../store/themeStore';
import { useTypography } from '../../store/typographyStore';
import { stripMarkdown } from '../../utils/markdown';
import { useSettingsStore } from '../../store/settingsStore';
import { strings } from '../../i18n/strings';

import { Note } from '../../store/notesStore';

interface BentoCardProps {
    note: Note;
    date: string;
    selected?: boolean;
    isSelectionMode?: boolean;
    onPress?: () => void;
    onLongPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const BentoCard = React.memo(({
    note,
    date,
    selected = false,
    isSelectionMode = false,
    onPress,
    onLongPress,
}: BentoCardProps) => {
    if (!note) return null;
    const { title, body: preview, tag, pinned } = note;
    const { colors, radius, shadow, font, isDark } = useTheme();
    const lang = useSettingsStore(s => s.language);
    const loc = strings[lang] || strings['En'];
    const type = useTypography();
    const cleanPreview = stripMarkdown(preview);
    const pressed = useSharedValue(0);

    const s = useMemo(() => StyleSheet.create({
        card: {
            marginVertical: 6,
            backgroundColor: selected ? colors.accentBg : colors.bgRaised,
            borderColor: selected ? colors.accent : (pinned ? colors.accent : colors.strokeDim),
            borderWidth: 1.5,
            borderRadius: radius.lg,
            borderCurve: 'continuous',
            ...shadow.soft,
            shadowColor: colors.shadow,
            elevation: 2,
        },
        content: {
            paddingVertical: 18,
            paddingHorizontal: 20,
        },
        title: {
            ...type.titleLarge,
            fontFamily: font.sansBold,
            color: (selected || pinned) ? colors.accent : colors.ink,
            marginBottom: 4,
            paddingVertical: 2,
            lineHeight: type.titleLarge.lineHeight,
        },
        preview: {
            ...type.bodyLarge,
            fontFamily: font.sans,
            color: colors.inkMid,
            lineHeight: type.bodyLarge.lineHeight,
            opacity: 0.85,
        },
        metaRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 12,
        },
        date: {
            ...type.bodySmall,
            fontFamily: font.mono,
            color: colors.inkDim,
        },
        tagChip: {
            borderWidth: 1,
            paddingVertical: 4,
            paddingHorizontal: 10,
            backgroundColor: colors.accentBg,
            borderColor: colors.accentDim,
            borderRadius: radius.md,
            justifyContent: 'center',
            alignItems: 'center',
        },
        tagText: {
            ...type.labelMedium,
            fontFamily: font.sansBold,
            color: colors.accent,
            fontSize: Math.max(11, Math.round(type.labelMedium.fontSize * 0.88)),
            lineHeight: Math.round(type.labelMedium.lineHeight * 0.95),
            textAlignVertical: 'center',
        },
        selectionIcon: {
            position: 'absolute',
            top: 12,
            right: 12,
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: colors.accent,
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10,
        },
        unselectedIcon: {
            position: 'absolute',
            top: 12,
            right: 12,
            width: 22,
            height: 22,
            borderRadius: 11,
            borderWidth: 1.5,
            borderColor: colors.stroke,
            backgroundColor: 'transparent',
            zIndex: 10,
        }
    }), [colors, radius, shadow, font, pinned, type, selected]);

    const animStyle = useAnimatedStyle(() => {
        return {
            transform: [
                { scale: withTiming(pressed.value && !isSelectionMode ? 0.98 : 1, { duration: 150 }) }
            ],
            elevation: withTiming(pressed.value && !isSelectionMode ? shadow.gentle.elevation : shadow.soft.elevation, { duration: 150 })
        };
    });

    return (
        <AnimatedPressable
            onPress={onPress}
            onLongPress={onLongPress}
            onPressIn={() => { pressed.value = 1; }}
            onPressOut={() => { pressed.value = 0; }}
            style={[s.card, animStyle]}
            delayLongPress={300}
            testID={`note-card-${note.id}`}
        >
            {selected ? (
                <View style={s.selectionIcon}>
                    <AppIcon name="check" size={14} color={colors.onAccent} strokeWidth={2.5} />
                </View>
            ) : isSelectionMode ? (
                <View style={s.unselectedIcon} />
            ) : null}
            <View style={s.content}>
                <Text style={s.title} numberOfLines={1} ellipsizeMode="tail" maxFontSizeMultiplier={1.2}>
                    {pinned ? (
                        <AppIcon name="pin" size={14} color={colors.accent} filled />
                    ) : null}
                    {pinned ? ' ' : ''}
                    {title || loc.untitled || 'Untitled'}
                </Text>

                {cleanPreview ? (
                    <Text style={s.preview} numberOfLines={2} ellipsizeMode="tail" maxFontSizeMultiplier={1.2}>
                        {cleanPreview}
                    </Text>
                ) : null}

                <View style={s.metaRow}>
                    <Text style={s.date}>{date}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {tag ? (
                            <View style={s.tagChip}>
                                <Text style={s.tagText}>{tag}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>
            </View>
        </AnimatedPressable>
    );
});
