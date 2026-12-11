import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, StatusBar, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../../components/ui/AppIcon';
import { useNotesStore } from '../../store/notesStore';
import { useTheme } from '../../store/themeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { strings } from '../../i18n/strings';
import { BentoCard } from '../../components/ui/BentoCard';
import { ThemedModal } from '../../components/ui/ThemedModal';
import { toIntlLocale } from '../../utils/appLocale';

const NoteSeparator = () => <View style={{ height: 8 }} />;

export default function TrashScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const theme = useTheme();
    const { colors, font, shadow, radius } = theme;
    const lang = useSettingsStore(s => s.language);
    const loc = strings[lang] || strings['En'];

    const getDeletedNotes = useNotesStore((s) => s.getDeletedNotes);
    const restoreNote = useNotesStore((s) => s.restoreNote);
    const permanentlyDeleteNote = useNotesStore((s) => s.permanentlyDeleteNote);
    const emptyTrash = useNotesStore((s) => s.emptyTrash);

    const deletedNotes = getDeletedNotes();

    const [showActionModal, setShowActionModal] = useState(false);
    const [selectedActionId, setSelectedActionId] = useState<number | null>(null);
    const [showEmptyTrashModal, setShowEmptyTrashModal] = useState(false);

    const handleNotePress = (id: number) => {
        setSelectedActionId(id);
        setShowActionModal(true);
    };

    const handleRestore = () => {
        if (selectedActionId !== null) restoreNote(selectedActionId);
        setShowActionModal(false);
    };

    const handlePermanentDelete = () => {
        if (selectedActionId !== null) permanentlyDeleteNote(selectedActionId);
        setShowActionModal(false);
    };

    const s = useMemo(() => StyleSheet.create({
        root: {
            flex: 1,
            backgroundColor: colors.bg,
            paddingTop: Math.max(insets.top, 24),
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 14,
            borderBottomWidth: 1,
            borderBottomColor: colors.strokeDim,
        },
        backBtn: {
            width: 44,
            height: 44,
            borderRadius: 22,
            borderWidth: 1.5,
            borderColor: colors.stroke,
            backgroundColor: colors.bgRaised,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 14,
            ...shadow.gentle,
            shadowColor: colors.shadow,
        },
        title: {
            fontFamily: font.sansBold,
            fontSize: 22,
            lineHeight: 28,
            color: colors.ink,
            flex: 1,
            marginRight: 8,
        },
        emptyAllBtn: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 40,
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            backgroundColor: colors.dangerBg,
            borderWidth: 1,
            borderColor: colors.danger,
            flexShrink: 0,
        },
        emptyAllText: {
            fontFamily: font.sansSemi,
            fontSize: 12,
            lineHeight: 20,
            textAlignVertical: 'center',
            color: colors.danger,
        },

        listContent: { paddingBottom: Math.max(insets.bottom, 24) + 72, paddingTop: 16 },
        noteContainer: { paddingHorizontal: 20 },

        empty: { paddingTop: 60, alignItems: 'center' },
        emptyTitle: { fontFamily: font.sansSemi, fontSize: 16 * theme.fontSize, color: colors.inkMid, marginBottom: 6 },
        emptySub: { fontFamily: font.mono, fontSize: 12 * theme.fontSize, color: colors.inkDim },
    }), [colors, font, insets.bottom, insets.top, theme.fontSize, radius, shadow]);

    return (
        <View style={s.root}>
            <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} translucent={false} />

            <View style={s.header}>
                <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={theme.hitSlop} accessibilityLabel="Back">
                    <AppIcon name="arrowLeft" size={22} color={colors.ink} />
                </Pressable>
                <Text
                    style={s.title}
                    numberOfLines={1}
                >
                    {loc.trash}
                </Text>
                {deletedNotes.length > 0 && (
                    <Pressable onPress={() => setShowEmptyTrashModal(true)} style={s.emptyAllBtn} hitSlop={theme.hitSlop} accessibilityLabel="Empty trash">
                        <AppIcon name="trash" size={18} color={colors.danger} />
                        <Text
                            style={s.emptyAllText}
                            numberOfLines={1}
                        >
                            {loc.emptyAll || 'Empty All'}
                        </Text>
                    </Pressable>
                )}
            </View>

            <FlatList
                data={deletedNotes}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={s.listContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                    <View style={s.noteContainer}>
                        <BentoCard
                            note={item}
                            date={new Date(item.updated_at).toLocaleDateString(toIntlLocale(lang), { day: 'numeric', month: 'short' })}
                            onPress={() => handleNotePress(item.id)}
                        />
                    </View>
                )}
                ItemSeparatorComponent={NoteSeparator}
                ListEmptyComponent={
                    <View style={s.empty}>
                        <Text style={s.emptyTitle}>{loc.trashEmpty}</Text>
                        <Text style={s.emptySub}>{loc.trashEmptySub}</Text>
                    </View>
                }
            />

            <ThemedModal
                visible={showActionModal}
                title={loc.trash}
                onClose={() => setShowActionModal(false)}
                actions={[
                    {
                        label: loc.restore,
                        style: 'default',
                        onPress: handleRestore
                    },
                    {
                        label: loc.deleteForever,
                        style: 'destructive',
                        onPress: handlePermanentDelete
                    },
                    {
                        label: loc.editor.cancel,
                        style: 'cancel',
                        onPress: () => setShowActionModal(false)
                    }
                ]}
            />

            <ThemedModal
                visible={showEmptyTrashModal}
                title={loc.emptyTrash || 'Empty Trash'}
                subtitle={`${loc.emptyTrashConfirm || 'Permanently delete all'} ${deletedNotes.length} ${loc.trashNotes || 'notes in trash? This cannot be undone.'}`}
                onClose={() => setShowEmptyTrashModal(false)}
                actions={[
                    {
                        label: `${loc.deleteAll || 'Delete All'} (${deletedNotes.length})`,
                        style: 'destructive',
                        onPress: () => {
                            emptyTrash();
                            setShowEmptyTrashModal(false);
                        }
                    },
                    {
                        label: loc.editor.cancel,
                        style: 'cancel',
                        onPress: () => setShowEmptyTrashModal(false)
                    }
                ]}
            />
        </View>
    );
}
