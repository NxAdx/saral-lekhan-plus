import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { 
    useAnimatedStyle, 
    useSharedValue, 
    withSpring, 
    withTiming, 
    runOnJS,
    withDelay
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore } from '../../store/toastStore';
import { useTheme } from '../../store/themeStore';
import { AppIcon } from './AppIcon';

export function ToastPill() {
    const { visible, message, type, hideToast } = useToastStore();
    const theme = useTheme();
    const insets = useSafeAreaInsets();
    const { colors, font, shadow } = theme;

    const translateY = useSharedValue(-100);
    const opacity = useSharedValue(0);

    useEffect(() => {
        if (visible) {
            opacity.value = withTiming(1, { duration: 200 });
            translateY.value = withSpring(0, { damping: 15, stiffness: 200 }, () => {
                // Wait 2.5 seconds, then hide
                translateY.value = withDelay(2500, withTiming(-100, { duration: 300 }, () => {
                    opacity.value = withTiming(0, { duration: 100 });
                    runOnJS(hideToast)();
                }));
            });
        }
    }, [visible]);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateY: translateY.value }],
            opacity: opacity.value,
        };
    });

    if (!visible && opacity.value === 0) return null;

    let iconColor = colors.inkMid;
    if (type === 'success') {
        iconColor = colors.success;
    } else if (type === 'error') {
        iconColor = colors.danger;
    }

    const paddingTop = Math.max(insets.top, 16) + 12;

    return (
        <Animated.View style={[styles.container, { top: paddingTop }, animatedStyle]} pointerEvents="none">
            <View style={[styles.pill, { backgroundColor: colors.bgRaised, borderColor: colors.strokeDim, ...shadow.gentle, shadowColor: colors.shadow }]}>
                <AppIcon
                    name={type === 'success' ? 'check' : type === 'error' ? 'alertCircle' : 'infoCircle'}
                    size={18}
                    color={iconColor}
                />
                <Text style={[styles.text, { color: colors.ink, fontFamily: font.sansSemi }]} numberOfLines={2}>
                    {message}
                </Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 9999,
        elevation: 9999,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 99,
        borderWidth: 1,
        maxWidth: '85%',
    },
    text: {
        fontSize: 14,
        lineHeight: 20,
    }
});
