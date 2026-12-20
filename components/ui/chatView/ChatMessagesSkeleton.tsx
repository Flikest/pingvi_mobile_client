import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSettings } from '../../../hooks/useSettings';

type SkeletonItem = {
    id: string;
    isMy: boolean;
    showAvatar: boolean;
    showNickname: boolean;
    lines: number[]; // ширина полосок текста в %
};

const SKELETON_MESSAGES: SkeletonItem[] = [
    { id: '1', isMy: false, showAvatar: true, showNickname: true, lines: [75, 45] },
    { id: '2', isMy: true, showAvatar: false, showNickname: false, lines: [65] },
    { id: '3', isMy: false, showAvatar: true, showNickname: true, lines: [85, 70, 40] },
    { id: '4', isMy: true, showAvatar: false, showNickname: false, lines: [80, 50] },
    { id: '5', isMy: false, showAvatar: true, showNickname: false, lines: [60] },
    { id: '6', isMy: true, showAvatar: false, showNickname: false, lines: [55] },
    { id: '7', isMy: false, showAvatar: true, showNickname: true, lines: [72, 38] },
];

export function ChatMessagesSkeleton({ isGroupOrChannel = true }: { isGroupOrChannel?: boolean }) {
    const { settings } = useSettings();
    const pulseAnim = useRef(new Animated.Value(0.35)).current;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 0.75,
                    duration: 850,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 0.35,
                    duration: 850,
                    useNativeDriver: true,
                }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [pulseAnim]);

    return (
        <View style={styles.listContent}>
            {SKELETON_MESSAGES.map((item) => {
                const isMy = item.isMy;
                const showAvatar = !isMy && isGroupOrChannel && item.showAvatar;
                const showNickname = !isMy && isGroupOrChannel && item.showNickname;

                return (
                    <View
                        key={item.id}
                        style={[
                            styles.messageWrapper,
                            isMy ? styles.myMessageWrapper : styles.otherMessageWrapper,
                        ]}
                    >
                        {showAvatar ? (
                            <View style={styles.avatarContainer}>
                                <Animated.View style={[styles.avatar, { opacity: pulseAnim }]} />
                            </View>
                        ) : (
                            !isMy && isGroupOrChannel && <View style={styles.avatarSpacer} />
                        )}

                        <View style={isMy ? styles.myMessageContainer : styles.otherMessageContainer}>
                            {showNickname && (
                                <Animated.View style={[styles.nickNameSkeleton, { opacity: pulseAnim }]} />
                            )}

                            <Animated.View
                                style={[
                                    isMy
                                        ? [styles.myMessageBubble, { backgroundColor: settings.myMessageColor || '#1f2937' }]
                                        : [styles.otherMessageBubble, { backgroundColor: settings.otherMessageColor || '#181b22' }],
                                    { opacity: pulseAnim },
                                ]}
                            >
                                <View style={styles.linesColumn}>
                                    {item.lines.map((lineWidth, idx) => (
                                        <View
                                            key={idx}
                                            style={[
                                                styles.textLine,
                                                isMy ? styles.myTextLine : styles.otherTextLine,
                                                { width: `${lineWidth}%` },
                                            ]}
                                        />
                                    ))}
                                </View>

                                <View style={styles.footer}>
                                    <View
                                        style={[
                                            styles.timeSkeleton,
                                            isMy ? styles.myTimeSkeleton : styles.otherTimeSkeleton,
                                        ]}
                                    />
                                </View>
                            </Animated.View>
                        </View>
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    listContent: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingHorizontal: 12,
        paddingVertical: 16,
        paddingBottom: 8,
        backgroundColor: '#0a0c10',
    },
    messageWrapper: {
        marginVertical: 3,
        paddingHorizontal: 10,
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    myMessageWrapper: {
        justifyContent: 'flex-end',
    },
    otherMessageWrapper: {
        justifyContent: 'flex-start',
    },
    avatarContainer: {
        marginRight: 8,
        marginBottom: 2,
    },
    avatarSpacer: {
        width: 40, // 32 (avatar) + 8 (marginRight)
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.15)',
        backgroundColor: 'rgba(255,255,255,0.12)',
    },
    nickNameSkeleton: {
        width: 78,
        height: 11,
        borderRadius: 5,
        backgroundColor: 'rgba(255, 255, 255, 0.14)',
        marginBottom: 5,
        marginLeft: 6,
    },
    myMessageContainer: {
        width: '72%',
        maxWidth: '80%',
        alignSelf: 'flex-end',
    },
    otherMessageContainer: {
        width: '75%',
        maxWidth: '80%',
        alignSelf: 'flex-start',
    },
    myMessageBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        borderBottomRightRadius: 6,
    },
    otherMessageBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        borderBottomLeftRadius: 6,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    linesColumn: {
        gap: 7,
    },
    textLine: {
        height: 12,
        borderRadius: 6,
    },
    myTextLine: {
        backgroundColor: 'rgba(10, 12, 16, 0.22)',
    },
    otherTextLine: {
        backgroundColor: 'rgba(241, 245, 249, 0.14)',
    },
    footer: {
        alignSelf: 'flex-end',
        marginTop: 6,
    },
    timeSkeleton: {
        width: 28,
        height: 8,
        borderRadius: 4,
    },
    myTimeSkeleton: {
        backgroundColor: 'rgba(10, 12, 16, 0.2)',
    },
    otherTimeSkeleton: {
        backgroundColor: 'rgba(241, 245, 249, 0.12)',
    },
});
