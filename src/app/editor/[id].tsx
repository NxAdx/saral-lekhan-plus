import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, TextInput, StyleSheet, Pressable,
  KeyboardAvoidingView, Platform, StatusBar, ScrollView, BackHandler, Keyboard,
} from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, withTiming, useSharedValue } from 'react-native-reanimated';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { RichEditor } from 'react-native-pell-rich-editor';
import { useNotesStore } from '../../store/notesStore';
import { useTheme } from '../../store/themeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { strings } from '../../i18n/strings';
import { wordCount, markdownToHtml, stripMarkdown } from '../../utils/markdown';
import { htmlToMarkdown } from '../../utils/htmlToMarkdown';
import { AppIcon } from '../../components/ui/AppIcon';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { ThemedModal } from '../../components/ui/ThemedModal';
import { TableBuilderModal } from '../../components/ui/TableBuilderModal';
import { SparkLoadingModal } from '../../components/ui/SparkLoadingModal';
import { WebShareModal } from '../../components/ui/WebShareModal';
import { FloatingSelectionBar, SelectionRect } from '../../components/editor/FloatingSelectionBar';
import { EditorFooterToolbar } from '../../components/editor/EditorFooterToolbar';
import { useAiStore } from '../../store/aiStore';
import { useRuntimeUxFlagsStore } from '../../store/runtimeUxFlagsStore';
import { useTypography } from '../../store/typographyStore';
import { AiService } from '../../services/aiService';
import * as Speech from 'expo-speech';
import { SparkGenerationPhase } from '../../types/spark';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { log } from '../../utils/Logger';
import { imageUriToDataUri, normalizeEditorHtmlImages } from '../../utils/editorMedia';
import { buildEditorCss } from '../../utils/editorCssTemplate';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRichEditorViewport } from '../../hooks/useRichEditorViewport';
import { useFooterMeasurement } from '../../hooks/useFooterMeasurement';
import { useToastStore } from '../../store/toastStore';
import { toBcp47Tag, toIntlLocale, detectSpeechLocale } from '../../utils/appLocale';
export default function EditNoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const theme = useTheme();
  const settings = useSettingsStore(); // to get fonts & language
  const { colors, font, radius, shadow } = theme;
  const type = useTypography();
  const loc = strings[settings.language] || strings['En'];
  const insets = useSafeAreaInsets();

  const notes = useNotesStore((s) => s.notes);
  const updateNote = useNotesStore((s) => s.updateNote);
  const deleteNote = useNotesStore((s) => s.deleteNote);
  const note = notes.find((n) => String(n.id) === id);

  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [bodyText, setBodyText] = useState(''); // Text representation for word count
  const [editorOffset, setEditorOffset] = useState(0);

  const [saved, setSaved] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showWebShareModal, setShowWebShareModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [showTableModal, setShowTableModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationPhase, setGenerationPhase] = useState<SparkGenerationPhase>('idle');
  const [isDirty, setIsDirty] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showFindReplaceModal, setShowFindReplaceModal] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [appAlert, setAppAlert] = useState<{ visible: boolean; title: string; subtitle: string }>({ visible: false, title: '', subtitle: '' });
  const ai = useAiStore();
  const sparkLoadingModalEnabled = useRuntimeUxFlagsStore((s) => s.flags.spark_loading_modal_v1);
  const sparkLoadingAnimationEnabled = useRuntimeUxFlagsStore((s) => s.flags.spark_loading_animation_v1);

  const richText = useRef<RichEditor>(null);
  const { footerHeight, handleFooterLayout } = useFooterMeasurement();
  const {
    editorSurfaceMinHeight,
    handleCursorPosition,
    handleEditorHeightChange,
    handleScroll,
    handleViewportLayout,
    scrollRef,
    showBackToTop,
  } = useRichEditorViewport(260, Math.max(footerHeight, 140));
  const isMounted = useRef(false);
  const isApplyingInitialContent = useRef(false);
  const [editorReady, setEditorReady] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectionRect, setSelectionRect] = useState<SelectionRect | null>(null);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const toggleSpeech = async () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      const textToSpeak = stripMarkdown(bodyText).trim() || loc.editor.titlePlaceholder;
      
      let langToUse: string | undefined = undefined;
      if (settings.ttsLanguage === 'auto') {
        langToUse = detectSpeechLocale(textToSpeak, settings.language);
      } else if (settings.ttsLanguage !== 'system') {
        langToUse = settings.ttsLanguage;
      }

      setIsSpeaking(true);
      Speech.speak(textToSpeak, {
        language: langToUse,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  };
  const finishGeneration = useCallback(
    (nextPhase: SparkGenerationPhase) => {
      setGenerationPhase(nextPhase);
      const holdMs = sparkLoadingModalEnabled ? 220 : 0;
      setTimeout(() => {
        setIsGenerating(false);
        setGenerationPhase('idle');
      }, holdMs);
    },
    [sparkLoadingModalEnabled]
  );

  const aiPhaseLabel = useMemo(() => {
    switch (generationPhase) {
      case 'preparing':
        return loc.editor.aiLoadingPreparing;
      case 'generating':
        return loc.editor.aiLoadingGenerating;
      case 'applying':
        return loc.editor.aiLoadingApplying;
      case 'done':
        return loc.editor.done;
      case 'error':
        return loc.editor.aiLoadingError;
      default:
        return loc.editor.aiLoadingGenerating;
    }
  }, [generationPhase, loc.editor]);

  useEffect(() => {
    isMounted.current = true;
    log.info(`Opening note: ${id}`);
    setEditorReady(false);

    if (note) {
      setTitle(note.title);
      setTag(note.tag || '');
      const stripped = note.body.replace(/<[^>]*>?/gm, ' ');
      setBodyText(stripped || '');
    }

    // Inject List & Quote Breakout Script — uses 'beforeinput' instead of
    // 'keydown' because Android virtual keyboards don't reliably fire keydown
    // with e.key === 'Enter'. The 'beforeinput' event fires consistently on
    // both platforms with inputType === 'insertParagraph' for Enter.
    const script = `
      (function() {
        document.documentElement.lang = ${JSON.stringify(toBcp47Tag(settings.language))};
        if (window.__breakoutListenerAdded) return;
        window.__breakoutListenerAdded = true;
        document.addEventListener('beforeinput', function(e) {
          if (e.inputType !== 'insertParagraph') return;
          var selection = window.getSelection();
          if (!selection || selection.rangeCount === 0) return;
          var range = selection.getRangeAt(0);
          var node = range.startContainer;
          while (node && node.nodeName !== 'LI' && node.nodeName !== 'BLOCKQUOTE' && node.nodeName !== 'BODY') {
            node = node.parentNode;
          }
          if (node && node.nodeName === 'BLOCKQUOTE' && node.textContent.trim() === '') {
            e.preventDefault();
            document.execCommand('formatBlock', false, 'div');
          } else if (node && node.nodeName === 'LI' && node.textContent.trim() === '') {
            e.preventDefault();
            document.execCommand('outdent', false, null);
          }
        });

        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        window.addEventListener('scroll', function() { window.scrollTo(0,0); });

        document.addEventListener('selectionchange', function() {
          var sel = window.getSelection();
          if (!sel || sel.rangeCount === 0) return;
          var node = sel.anchorNode;
          
          var hasSelection = !sel.isCollapsed && sel.toString().trim().length > 0;
          var rect = null;
          if (hasSelection) {
            var range = sel.getRangeAt(0);
            rect = range.getBoundingClientRect();
          }

          if (!node) return;
          if (node.nodeType === 3) node = node.parentNode;
          var y = 0;
          var el = node;
          while(el && !isNaN(el.offsetTop)) {
              y += el.offsetTop;
              el = el.offsetParent;
          }
          window.ReactNativeWebView.postMessage(JSON.stringify({ 
             type: 'CURSOR_Y', 
             data: y,
             selection: hasSelection ? {
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                text: sel.toString().trim()
             } : null
          }));
        });
      })();
      true;
    `;

    const timer = setTimeout(() => {
      if (isMounted.current) {
        // @ts-ignore - Pell library uses lowercase 's'
        richText.current?.injectJavascript(script);
      }
    }, 800);

    return () => {
      isMounted.current = false;
      clearTimeout(timer);
    };
  }, [id, note?.id]);

  useEffect(() => {
    if (!editorReady || !note) return;

    let cancelled = false;

    const applyEditorContent = async () => {
      const normalizedHtml = await normalizeEditorHtmlImages(note.body || '');
      if (cancelled) return;

      isApplyingInitialContent.current = true;
      richText.current?.setContentHTML(normalizedHtml);
      setBodyText(stripMarkdown(normalizedHtml));

      if (normalizedHtml !== note.body) {
        updateNote(note.id, { body: normalizedHtml });
      }

      setTimeout(() => {
        if (!cancelled) {
          isApplyingInitialContent.current = false;
        }
      }, 250);
    };

    applyEditorContent().catch((error) => {
      log.warn('Failed to normalize editor images on load.', error as any);
      isApplyingInitialContent.current = false;
    });

    return () => {
      cancelled = true;
    };
  }, [editorReady, note?.id]);

  const showSaved = useCallback(() => {
    setSaved(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    useToastStore.getState().showToast(loc.editor?.savedSubtitle || 'Note saved', 'success');
    setTimeout(() => setSaved(false), 1500);
  }, [loc]);



  useEffect(() => {
    const onBackPress = () => {
      if (isDirty && !settings.autoSave) {
        setShowExitModal(true);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isDirty, settings.autoSave]);

  const handleSave = useCallback(async () => {
    const html = await richText.current?.getContentHtml();
    if (note) {
      updateNote(note.id, { title: title.trim(), body: html?.trim() || '', tag: tag.trim() });
      setIsDirty(false);
      showSaved();
    }
  }, [note, title, tag, updateNote, showSaved]);

  const handleDone = useCallback(async () => {
    Keyboard.dismiss();
    await handleSave();
    router.back();
  }, [handleSave, router]);

  const handleBack = useCallback(() => {
    if (isDirty && !settings.autoSave) {
      setShowExitModal(true);
    } else {
      router.back();
    }
  }, [isDirty, settings.autoSave, router]);

  const handleDelete = useCallback(() => {
    setShowDeleteModal(true);
  }, []);

  const insertHindiPunctuation = (char: string) => {
    richText.current?.insertText(char);
  };

  const handleInsertLink = () => {
    if (linkUrl.trim()) {
      richText.current?.insertLink('Link', linkUrl.trim());
      setLinkUrl('');
      setShowLinkModal(false);
    }
  };

  const handleInsertImage = () => {
    if (imageUrl.trim()) {
      richText.current?.insertImage(imageUrl.trim());
      setImageUrl('');
      setShowImageModal(false);
    }
  };

  const handleReplace = useCallback(() => {
    if (!findText.trim()) return;
    // Walk text nodes and replace first match
    const findStr = findText.trim();
    const repStr = replaceText;
    const script = `
      (function() {
        var found = false;
        function walk(node) {
          if (node.nodeType === 3) {
            var index = node.data.indexOf(${JSON.stringify(findStr)});
            if (index !== -1 && !found) {
              node.data = node.data.substring(0, index) + ${JSON.stringify(repStr)} + node.data.substring(index + ${JSON.stringify(findStr)}.length);
              found = true;
              return;
            }
          } else if (node.nodeType === 1 && node.childNodes && !/(script|style)/i.test(node.tagName)) {
            for (var i = 0; i < node.childNodes.length; i++) {
              walk(node.childNodes[i]);
              if (found) return;
            }
          }
        }
        walk(document.body);
        if (found) {
          // Trigger change event to notify RN
          var event = new Event('input', { bubbles: true });
          document.body.dispatchEvent(event);
        }
        return found;
      })();
    `;
    // @ts-ignore
    richText.current?.injectJavascript(script);
    setIsDirty(true);
  }, [findText, replaceText]);

  const handleReplaceAll = useCallback(() => {
    if (!findText.trim()) return;
    const findStr = findText.trim();
    const repStr = replaceText;
    const script = `
      (function() {
        function escapeRegExp(string) {
          return string.replace(/[.*+?^$\${}()|[\\]\\\\]/g, '\\\\$&');
        }
        var count = 0;
        function walk(node) {
          if (node.nodeType === 3) {
            var regex = new RegExp(escapeRegExp(${JSON.stringify(findStr)}), 'g');
            if (regex.test(node.data)) {
              node.data = node.data.replace(regex, ${JSON.stringify(repStr)});
              count++;
            }
          } else if (node.nodeType === 1 && node.childNodes && !/(script|style)/i.test(node.tagName)) {
            for (var i = 0; i < node.childNodes.length; i++) {
              walk(node.childNodes[i]);
            }
          }
        }
        walk(document.body);
        if (count > 0) {
          var event = new Event('input', { bubbles: true });
          document.body.dispatchEvent(event);
        }
        return count;
      })();
    `;
    // @ts-ignore
    richText.current?.injectJavascript(script);
    setIsDirty(true);
  }, [findText, replaceText]);

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.45,
        base64: true,
      });

      if (!result.canceled && result.assets[0].uri) {
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : await imageUriToDataUri(asset.uri);
        richText.current?.insertImage(dataUri);
        setShowImageModal(false);
        log.info("Image inserted as Base64 data URI");
      }
    } catch (e) {
      console.error("Failed to pick image", e);
      setAppAlert({ visible: true, title: loc.error || "Error", subtitle: loc.editor?.aiLoadingError || "Could not load image." });
    }
  };

  const handlePrint = useCallback(async () => {
    try {
      if (!note) return;
      setShowExportModal(false);
      const htmlContent = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
            <title>${note.title || 'Note'}</title>
            <style>
              body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; padding: 40px; color: #1a1a1a; line-height: 1.8; font-size: 16px; }
              h1 { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; font-size: 32px; margin-bottom: 24px; color: #000; font-weight: 800; }
              h2 { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; font-size: 24px; margin-top: 24px; margin-bottom: 12px; font-weight: 700; color: #222; }
              blockquote { border-left: 4px solid #C14E28; padding-left: 16px; font-style: italic; color: #555; background: #f9f9f9; padding: 12px 16px; margin: 16px 0; border-radius: 4px; }
              ul, ol { margin-top: 10px; margin-bottom: 10px; padding-left: 24px; }
              li { margin-bottom: 6px; }
            </style>
          </head>
          <body>
            <h1>${note.title}</h1>
            <div>${note.body}</div>
          </body>
        </html>
      `;
      await Print.printAsync({ html: htmlContent });
    } catch (e) {
      console.warn(e);
    }
  }, [note]);

  const handleExportTextFile = useCallback(async (ext: 'txt' | 'md') => {
    try {
      if (!note) return;
      setShowExportModal(false);
      const safeTitle = (note.title || 'Untitled_Note').replace(/[^a-zA-Z0-9\u0900-\u0DFF -]/g, '').trim().replace(/ /g, '_') || `note_${note.id}`;
      const filename = `${safeTitle}.${ext}`;
      const newUri = `${FileSystem.cacheDirectory}${filename}`;
      const plainBody = stripMarkdown(note.body || bodyText);
      const content = ext === 'txt'
        ? `${note.title ? note.title + '\n\n' : ''}${plainBody}`
        : `${note.title ? '# ' + note.title + '\n\n' : ''}${htmlToMarkdown(note.body || '')}`;
      await FileSystem.writeAsStringAsync(newUri, content);
      await Sharing.shareAsync(newUri, { dialogTitle: safeTitle });
    } catch (e) {
      console.warn(e);
    }
  }, [note, bodyText]);

  const handleAiTitle = async () => {
    if (isGenerating) return;
    if (!bodyText.trim()) return;
    setShowAiModal(false);
    let didSucceed = false;
    try {
      setGenerationPhase('preparing');
      setIsGenerating(true);
      setGenerationPhase('generating');
      const generatedTitle = await AiService.getSmartTitle(bodyText.trim());
      setGenerationPhase('applying');
      setTitle(generatedTitle);
      didSucceed = true;
    } catch (e: any) {
      setGenerationPhase('error');
      setAppAlert({ visible: true, title: loc.editor?.sparkAiErrorTitle || "Spark AI Error", subtitle: e.message || loc.editor?.aiLoadingError });
    } finally {
      finishGeneration(didSucceed ? 'done' : 'error');
    }
  };

  const handleAiSummary = async () => {
    if (isGenerating) return;
    if (!bodyText.trim()) return;
    setShowAiModal(false);
    let didSucceed = false;
    try {
      setGenerationPhase('preparing');
      setIsGenerating(true);
      setGenerationPhase('generating');
      const summary = await AiService.getSummarization(bodyText.trim());
      setGenerationPhase('applying');
      setSummaryText(summary);
      setShowSummaryModal(true);
      didSucceed = true;
    } catch (e: any) {
      setGenerationPhase('error');
      setAppAlert({ visible: true, title: loc.editor?.sparkAiErrorTitle || "Spark AI Error", subtitle: e.message || loc.editor?.aiLoadingError });
    } finally {
      finishGeneration(didSucceed ? 'done' : 'error');
    }
  };

  const handleCustomAiPrompt = async () => {
    if (isGenerating) return;
    if (!aiPrompt.trim()) return;
    setShowPromptModal(false);
    let didSucceed = false;
    try {
      setGenerationPhase('preparing');
      setIsGenerating(true);
      setGenerationPhase('generating');
      const output = await AiService.getDynamicGeneration(aiPrompt.trim());
      setGenerationPhase('applying');
      richText.current?.insertHTML(`<br><br>${markdownToHtml(output)}<br>`);
      setAiPrompt('');
      didSucceed = true;
    } catch (e: any) {
      setGenerationPhase('error');
      setAppAlert({ visible: true, title: loc.editor?.sparkAiErrorTitle || "Spark AI Error", subtitle: e.message || loc.editor?.aiLoadingError });
    } finally {
      finishGeneration(didSucceed ? 'done' : 'error');
    }
  };

  const handleAiFormat = async () => {
    if (isGenerating) return;
    if (!bodyText.trim()) return;
    setShowAiModal(false);
    let didSucceed = false;
    try {
      setGenerationPhase('preparing');
      setIsGenerating(true);
      setGenerationPhase('generating');
      const output = await AiService.getFormatNote(bodyText.trim());
      setGenerationPhase('applying');
      richText.current?.setContentHTML(markdownToHtml(output));
      didSucceed = true;
    } catch (e: any) {
      setGenerationPhase('error');
      setAppAlert({ visible: true, title: loc.editor?.sparkAiErrorTitle || "Spark AI Error", subtitle: e.message || loc.editor?.aiLoadingError });
    } finally {
      finishGeneration(didSucceed ? 'done' : 'error');
    }
  };

  const s = useMemo(() => StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg, paddingTop: Math.max(insets.top, 20) },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.strokeDim },
    circleBtn: {
      width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: colors.stroke,
      backgroundColor: colors.bgRaised, justifyContent: 'center', alignItems: 'center',
      ...shadow.gentle, shadowColor: colors.shadow
    },
    circleBtnActive: { backgroundColor: colors.accent, borderColor: colors.accentDark },
    headerMid: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
    headerDate: { fontFamily: font.mono, fontSize: 11, color: colors.inkDim },
    savedBadge: { fontFamily: font.sansBold, fontSize: 10, color: colors.accent, marginTop: 2, lineHeight: 14 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 0 },
    doneBtn: {
      height: 40,
      minWidth: 72,
      paddingHorizontal: 16,
      borderRadius: radius.pill,
      borderCurve: 'continuous',
      backgroundColor: colors.accent,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
      flexShrink: 0,
      ...shadow.gentle,
      shadowColor: colors.accentDark,
    },
    doneBtnActive: { transform: [{ translateY: 2 }], shadowOffset: { width: 0, height: 1 }, elevation: 1 },
    doneBtnText: {
      fontFamily: font.sansBold,
      fontSize: 13,
      color: colors.onAccent,
      textAlign: 'center',
      textAlignVertical: 'center',
    },
    exportBtnText: { color: colors.onAccent }, // High contrast for share/export

    editorFrame: { flex: 1 },
    titleBox: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.strokeDim,
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.bg,
    },
    titleInput: {
      fontFamily: settings.language === 'En' ? font.display : font.sansBold,
      fontSize: 22,
      fontWeight: '700',
      color: colors.ink,
      padding: 0,
      lineHeight: 34,
      minHeight: 40,
    },
    editorViewport: { flex: 1 },
    editorScroll: { flex: 1 },
    editorScrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 16 },
    editorSurface: {
      flex: 1,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.strokeDim,
      backgroundColor: colors.bg,
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 16,
      overflow: 'hidden',
    },

    tagBox: { 
      flexDirection: 'row', 
      alignItems: 'center', 
      minHeight: 36,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.strokeDim,
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: colors.bg,
    },
    tagHash: { fontFamily: font.mono, fontSize: 14, color: colors.accent, marginRight: 4 },
    tagInput: { ...type.bodyLarge, fontFamily: font.sans, color: colors.inkMid, flex: 1, padding: 0 },

    notFound: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
    notFoundText: { fontFamily: font.sansSemi, fontSize: 14, color: colors.inkMid },
  }), [colors, font, insets.top, radius, shadow, theme.fontSize, type.bodyLarge, settings.language]);

  if (!note && !isDeleting) {
    return (
      <View style={s.root}>
        <View style={s.notFound}>
          <Pressable onPress={() => router.back()} style={s.circleBtn} hitSlop={theme.hitSlop} accessibilityLabel="Back">
            <AppIcon name="arrowLeft" size={22} color={colors.ink} />
          </Pressable>
          <Text style={s.notFoundText}>{loc.editor.notFound}</Text>
        </View>
      </View>
    );
  }

  const dateStr = new Date(note?.updated_at || Date.now()).toLocaleDateString(toIntlLocale(settings.language), { day: 'numeric', month: 'short' }).toUpperCase();
  const wc = wordCount(bodyText);

  return (
    <View style={s.root}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />

      <View style={s.header}>
        <Pressable onPress={handleBack} style={s.circleBtn} hitSlop={theme.hitSlop} accessibilityLabel="Back">
          <AppIcon name="arrowLeft" size={22} color={colors.ink} />
        </Pressable>

        <View style={s.headerMid}>
          <Text style={s.headerDate}>{dateStr}</Text>
          {saved && <Text style={s.savedBadge}>{loc.editor.saved}</Text>}
          {isGenerating && !sparkLoadingModalEnabled && (
            <Text style={[s.savedBadge, { color: colors.accent }]}>
              {loc.editor.thinking || loc.editor.aiLoadingGenerating}
            </Text>
          )}
        </View>

        <View style={s.headerRight}>
          <Pressable onPress={() => { if (note) updateNote(note.id, { pinned: !note.pinned }) }} style={[s.circleBtn, note?.pinned && { borderColor: colors.accent, backgroundColor: colors.accentBg }]} hitSlop={theme.hitSlop} accessibilityLabel={note?.pinned ? 'Unpin note' : 'Pin note'}>
            <AppIcon name="pin" size={20} color={note?.pinned ? colors.accent : colors.ink} filled={Boolean(note?.pinned)} />
          </Pressable>
          <Pressable onPress={() => setShowExportModal(true)} style={s.circleBtn} hitSlop={theme.hitSlop} accessibilityLabel="Export note">
            <AppIcon name="export" size={20} color={colors.ink} />
          </Pressable>
          <Pressable onPress={handleDelete} style={s.circleBtn} hitSlop={theme.hitSlop} accessibilityLabel="Delete note">
            <AppIcon name="trash" size={20} color={colors.ink} />
          </Pressable>
          <Pressable onPress={handleDone} style={({ pressed }) => [s.doneBtn, pressed && s.doneBtnActive]} hitSlop={theme.hitSlop} testID="editor-done-button">
            <Text
              style={s.doneBtnText}
              numberOfLines={1}
            >
              {loc.editor.done}
            </Text>
          </Pressable>
        </View>
      </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.editorFrame}>
            <View style={s.editorViewport} onLayout={handleViewportLayout}>
              <ScrollView
                ref={scrollRef}
                style={s.editorScroll}
                contentContainerStyle={s.editorScrollContent}
                keyboardShouldPersistTaps="handled"
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                <View style={s.titleBox}>
                  <TextInput
                    style={s.titleInput}
                    placeholder={loc.editor.titlePlaceholder}
                    placeholderTextColor={colors.inkDim}
                    value={title}
                    onChangeText={(t) => { setTitle(t); setIsDirty(true); }}
                    multiline
                    blurOnSubmit
                    returnKeyType="next"
                    testID="editor-title-input"
                  />
                </View>

                <View style={s.tagBox}>
                  <Text style={s.tagHash}>#</Text>
                  <TextInput
                    style={s.tagInput}
                    placeholder={loc.editor.tagPlaceholder}
                    placeholderTextColor={colors.inkDim + '88'}
                    value={tag}
                    onChangeText={(t) => { setTag(t.replace(/\s/g, '')); setIsDirty(true); }}
                    autoCapitalize="none"
                  />
                </View>

                <View 
                  style={[s.editorSurface, { minHeight: editorSurfaceMinHeight }]}
                  onLayout={(e) => setEditorOffset(e.nativeEvent.layout.y)}
                >
                  <RichEditor
                    key={id}
                    ref={richText}
                    initialContentHTML=""
                    placeholder={loc.editor.bodyPlaceholder}
                    editorInitializedCallback={() => setEditorReady(true)}
                    editorStyle={{
                      backgroundColor: colors.bg,
                      color: colors.inkMid,
                      placeholderColor: colors.inkDim,
                      cssText: buildEditorCss({
                        fontSans: font.sans, fontSansBold: font.sansBold, fontSansSemi: font.sansSemi, fontMono: font.mono,
                        fontSize: theme.fontSize,
                        colorBg: colors.bg, colorBgRaised: colors.bgRaised, colorInk: colors.ink,
                        colorInkMid: colors.inkMid, colorInkDim: colors.inkDim, colorAccent: colors.accent, colorStroke: colors.stroke,
                      }),
                    }}
                    onChange={(html) => {
                      if (!isMounted.current || isApplyingInitialContent.current) return;
                      const stripped = html.replace(/<[^>]*>?/gm, ' ');
                      setBodyText(stripped);
                      setIsDirty(true);
                      if (settings.autoSave) {
                        updateNote(Number(id), { title, body: html, tag });
                      }
                    }}
                    scrollEnabled={false}
                    useContainer={false}
                    onCursorPosition={() => {}}
                    onMessage={(msg) => {
                      if (msg.type === 'CURSOR_Y') {
                        handleCursorPosition(Number(msg.data) + editorOffset);
                        const customMsg = msg as any;
                        if (customMsg.selection) {
                          setSelectionRect(customMsg.selection);
                        } else {
                          setSelectionRect(null);
                        }
                      }
                    }}
                    onHeightChange={handleEditorHeightChange}
                  />
                  <FloatingSelectionBar selectionRect={selectionRect} richTextRef={richText} />
                </View>
              </ScrollView>
              
              {/* Back to top button inside notes */}
              {showBackToTop && (
                <View style={{ position: 'absolute', bottom: 16, right: 16, zIndex: 10, elevation: 10 }} pointerEvents="box-none">
                  <Animated.View entering={FadeInDown} exiting={FadeOutDown}>
                    <Pressable
                      onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
                      style={[s.circleBtn, { backgroundColor: colors.bgRaised, width: 40, height: 40 }]}
                      hitSlop={theme.hitSlop}
                      accessibilityLabel="Back to top"
                    >
                      <AppIcon name="arrowUp" size={20} color={colors.ink} />
                    </Pressable>
                  </Animated.View>
                </View>
              )}
            </View>
          </View>

          <EditorFooterToolbar
            richText={richText}
            language={settings.language}
            loc={loc}
            hasApiKey={Boolean(ai.geminiApiKey)}
            isGenerating={isGenerating}
            ttsEnabled={settings.ttsEnabled}
            isSpeaking={isSpeaking}
            charCount={bodyText.trim().length}
            wordCountValue={wc}
            onLayout={handleFooterLayout}
            onOpenAi={() => {
              if (!ai.geminiApiKey) {
                setAppAlert({ visible: true, title: loc.plusFeatures?.sparkAiTitle || "Spark AI", subtitle: loc.editor?.sparkAiMissingKey || "Please add your Gemini API Key in Settings to use Spark AI features." });
                return;
              }
              if (!isGenerating) setShowAiModal(true);
            }}
            onOpenFindReplace={() => setShowFindReplaceModal(true)}
            onOpenLink={() => setShowLinkModal(true)}
            onOpenImage={() => setShowImageModal(true)}
            onOpenTable={() => setShowTableModal(true)}
            onInsertPunctuation={insertHindiPunctuation}
            onToggleSpeech={toggleSpeech}
          />
        </KeyboardAvoidingView>

      <SparkLoadingModal
        visible={sparkLoadingModalEnabled && isGenerating}
        phase={generationPhase}
        title={loc.editor.aiLoadingTitle}
        phaseLabel={aiPhaseLabel}
        hintText={loc.editor.aiLoadingPleaseWait}
        enableAnimation={sparkLoadingAnimationEnabled}
      />

      <ThemedModal
        visible={showDeleteModal}
        title={loc.editor.deleteNote}
        subtitle={loc.editor.deleteNoteSub}
        onClose={() => setShowDeleteModal(false)}
        actions={[
          {
            label: loc.editor.delete,
            style: 'destructive',
            onPress: () => {
              if (note) {
                setIsDeleting(true);
                setShowDeleteModal(false);
                router.back();
                setTimeout(() => deleteNote(note.id), 300);
              }
            }
          },
          {
            label: loc.editor.cancel,
            style: 'cancel',
            onPress: () => setShowDeleteModal(false)
          }
        ]}
      />

      <ThemedModal
        visible={showExportModal}
        title={loc.exportOptions}
        onClose={() => setShowExportModal(false)}
        actions={[
          {
            label: (loc as any).print || "Print",
            style: 'default',
            icon: <AppIcon name="print" size={18} color={colors.ink} />,
            onPress: handlePrint
          },
          {
            label: loc.exportMd || "Save as MD",
            style: 'default',
            icon: <AppIcon name="markdown" size={18} color={colors.ink} />,
            onPress: () => handleExportTextFile('md')
          },
          {
            label: loc.exportTxt || "Save as TXT",
            style: 'default',
            icon: <AppIcon name="fileText" size={18} color={colors.ink} />,
            onPress: () => handleExportTextFile('txt')
          },
          {
            label: loc.editor?.webShareExport || "Web Share Studio (PC)",
            style: 'default',
            icon: <AppIcon name="webShare" size={18} color={colors.ink} />,
            onPress: () => {
              setShowExportModal(false);
              setShowWebShareModal(true);
            }
          },
          {
            label: loc.editor.cancel,
            style: 'cancel',
            onPress: () => setShowExportModal(false)
          }
        ]}
      />

      <ThemedModal
        visible={showAiModal}
        title={loc.plusFeatures.aiDialogTitle}
        subtitle={loc.plusFeatures.aiDialogSub}
        onClose={() => setShowAiModal(false)}
        actions={[
          {
            label: loc.plusFeatures.aiFormat,
            style: 'default',
            onPress: handleAiFormat
          },
          {
            label: loc.plusFeatures.aiSmartTitle,
            style: 'default',
            onPress: handleAiTitle
          },
          {
            label: loc.plusFeatures.aiSummarize,
            style: 'default',
            onPress: handleAiSummary
          },
          {
            label: loc.plusFeatures.aiWriteForMe,
            style: 'default',
            onPress: () => {
              if (isGenerating) return;
              setShowAiModal(false);
              setTimeout(() => setShowPromptModal(true), 300);
            }
          },
          {
            label: loc.editor.cancel,
            style: 'cancel',
            onPress: () => setShowAiModal(false)
          }
        ]}
      />

      <ThemedModal
        visible={showPromptModal}
        title={loc.plusFeatures.aiWriteTitle}
        subtitle={loc.plusFeatures.aiWriteSub}
        onClose={() => setShowPromptModal(false)}
        customContent={
          <TextInput
            style={{
              padding: 12,
              borderRadius: radius.md,
              backgroundColor: colors.bg,
              color: colors.ink,
              fontFamily: font.sans,
              fontSize: 14 * theme.fontSize,
              borderWidth: 1,
              borderColor: colors.strokeDim,
              minHeight: 80,
              textAlignVertical: 'top'
            }}
            placeholder={loc.plusFeatures.aiWritePlaceholder}
            placeholderTextColor={colors.inkDim}
            value={aiPrompt}
            onChangeText={setAiPrompt}
            multiline
            autoFocus
          />
        }
        actions={[
          {
            label: loc.plusFeatures.aiGenerateBtn,
            style: 'default',
            onPress: handleCustomAiPrompt
          },
          {
            label: loc.editor.cancel,
            style: 'cancel',
            onPress: () => setShowPromptModal(false)
          }
        ]}
      />

      <ThemedModal
        visible={showSummaryModal}
        title={loc.plusFeatures.aiSummaryTitle}
        onClose={() => setShowSummaryModal(false)}
        customContent={
          <ScrollView style={{ maxHeight: 300, backgroundColor: colors.bg, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.strokeDim }}>
            <Text style={{ fontFamily: font.sans, fontSize: 14 * theme.fontSize, color: colors.inkMid, lineHeight: 22 * theme.fontSize }}>
              {stripMarkdown(summaryText)}
            </Text>
          </ScrollView>
        }
        actions={[
          {
            label: loc.settingsScreen.ok,
            style: 'default',
            onPress: () => setShowSummaryModal(false)
          },
          {
            label: loc.plusFeatures.aiSummaryInsert,
            style: 'cancel',
            onPress: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              richText.current?.insertHTML(`<br><br><blockquote><b>${loc.plusFeatures.aiSummaryPrefix}</b><br>${markdownToHtml(summaryText)}</blockquote><br>`);
              setShowSummaryModal(false);
            }
          }
        ]}
      />

      <ThemedModal
        visible={showExitModal}
        title={loc.editor.unsavedChanges}
        subtitle={loc.editor.unsavedChangesSub}
        onClose={() => setShowExitModal(false)}
        actions={[
          {
            label: loc.editor.save,
            style: 'default',
            onPress: handleDone
          },
          {
            label: loc.editor.discard,
            style: 'destructive',
            onPress: () => router.back()
          },
          {
            label: loc.editor.cancel,
            style: 'cancel',
            onPress: () => setShowExitModal(false)
          }
        ]}
      />

      <ThemedModal
        visible={showLinkModal}
        title={loc.editor.insertLink}
        onClose={() => setShowLinkModal(false)}
        actions={[
          { label: loc.editor.save, style: 'default', onPress: handleInsertLink },
          { label: loc.editor.cancel, style: 'cancel', onPress: () => setShowLinkModal(false) }
        ]}
        customContent={
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: font.sansSemi, fontSize: 13, color: colors.inkMid }}>{loc.editor?.urlLabel || 'URL'}</Text>
            <TextInput
              style={{ backgroundColor: colors.bg, height: 48, paddingHorizontal: 14, borderRadius: radius.md, color: colors.ink, fontFamily: font.sans, fontSize: 14, borderWidth: 1.5, borderColor: colors.strokeDim }}
              placeholder="https://..."
              placeholderTextColor={colors.inkDim}
              value={linkUrl}
              onChangeText={setLinkUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        }
      />

      <ThemedModal
        visible={showImageModal}
        title={loc.editor.selectSource}
        onClose={() => setShowImageModal(false)}
        actions={[
          {
            label: loc.editor.pickGallery, style: 'default', onPress: handlePickImage, icon: <AppIcon name="image" size={18} color={colors.ink} />
          },
          { label: loc.editor.enterUrl, style: 'cancel', onPress: () => { /* Handle toggle to URL input if needed, but keeping it simple with direct actions */ } },
        ]}
        customContent={
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: font.sansSemi, fontSize: 13, color: colors.inkMid }}>{loc.editor?.imageUrlLabel || 'Image URL'}</Text>
            <TextInput
              style={{ backgroundColor: colors.bg, height: 48, paddingHorizontal: 14, borderRadius: radius.md, color: colors.ink, fontFamily: font.sans, fontSize: 14, borderWidth: 1.5, borderColor: colors.strokeDim }}
              placeholder={loc.editor.imageUrl}
              placeholderTextColor={colors.inkDim}
              value={imageUrl}
              onChangeText={setImageUrl}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={handleInsertImage}
            />
          </View>
        }
      />

      <ThemedModal
        visible={showFindReplaceModal}
        title={loc.editor.findReplace}
        onClose={() => setShowFindReplaceModal(false)}
        actions={[
          {
            label: loc.editor.replaceAll,
            style: 'default',
            onPress: handleReplaceAll
          },
          {
            label: loc.editor.replace,
            style: 'default',
            onPress: handleReplace
          },
          {
            label: loc.editor.cancel,
            style: 'cancel',
            onPress: () => setShowFindReplaceModal(false)
          }
        ]}
        customContent={
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: font.sansSemi, fontSize: 13, color: colors.inkMid }}>{loc.editor.findPlaceholder}</Text>
              <TextInput
                style={{ backgroundColor: colors.bg, height: 48, paddingHorizontal: 14, borderRadius: radius.md, color: colors.ink, fontFamily: font.sans, fontSize: 14, borderWidth: 1.5, borderColor: colors.strokeDim }}
                placeholder={loc.editor.findPlaceholder}
                placeholderTextColor={colors.inkDim}
                value={findText}
                onChangeText={setFindText}
                autoFocus
              />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: font.sansSemi, fontSize: 13, color: colors.inkMid }}>{loc.editor.replacePlaceholder}</Text>
              <TextInput
                style={{ backgroundColor: colors.bg, height: 48, paddingHorizontal: 14, borderRadius: radius.md, color: colors.ink, fontFamily: font.sans, fontSize: 14, borderWidth: 1.5, borderColor: colors.strokeDim }}
                placeholder={loc.editor.replacePlaceholder}
                placeholderTextColor={colors.inkDim}
                value={replaceText}
                onChangeText={setReplaceText}
              />
            </View>
          </View>
        }
      />

      <ThemedModal
        visible={appAlert.visible}
        title={appAlert.title}
        subtitle={appAlert.subtitle}
        onClose={() => setAppAlert(prev => ({ ...prev, visible: false }))}
        actions={[
          {
            label: loc.settingsScreen.ok,
            style: 'default',
            onPress: () => setAppAlert(prev => ({ ...prev, visible: false }))
          }
        ]}
      />
      <TableBuilderModal 
        visible={showTableModal} 
        onClose={() => setShowTableModal(false)} 
        onInsert={(html) => {
          richText.current?.insertHTML(html);
          setShowTableModal(false);
          setIsDirty(true);
        }}
      />
      <WebShareModal
        visible={showWebShareModal}
        onClose={() => setShowWebShareModal(false)}
        onShowToast={(msg) => setAppAlert({ visible: true, title: loc.settingsScreen?.webShareTitle || "Web Share Studio", subtitle: msg })}
      />
    </View>
  );
}


