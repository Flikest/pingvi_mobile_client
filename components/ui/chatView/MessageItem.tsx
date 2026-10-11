import { Message } from "@/dto/messages";
import dayjs from "dayjs";
import React, { memo, useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CandleDataset } from "../../../dto/dto";
import { useSettings } from "../../../hooks/useSettings";
import { CHAT_CHART_MOCK_DATA } from "../../../utils/mockData";
import AudioMessagePlayer from "./AudioMesagePlayer";
import ImageMessageGallery from "./ImageMessageGallery";
import { InvestChartMessage } from "./InvestChartMessage";
import { MarkdownMessage } from "./MarkdownMessage";
import VoiceMessagePlayer from "./PlaySound";
import { ReactionList } from "./ReactionList";
import { StickerBlock } from "./StickerBlock";
import { blockType } from "./types";
import VideoMessagePlayer from "./VideoMessagePlayer";
import VideoRingPlayer from "./VideoRingPlayer";

const MessageItemComponent = ({ 
    item,
    userName, 
    avatar, 
    reactions, 
    nickNameColor, 
    isSystem, 
    replyMessage,
    replyUserName,
    replyRoleColor,
    isHighlighted,
    onReplyPress,
}: { 
    item: any, 
    userName?: string, 
    avatar?: string, 
    reactions?: any[], 
    nickNameColor: string, 
    isSystem: boolean, 
    replyMessage: Message | null 
    replyUserName: string | null
    replyRoleColor: string | null
    isHighlighted?: boolean
    onReplyPress?: () => void
}) => {
    const messageBlocks: any[] = JSON.parse(item.message);
    const messageTime = dayjs(Number(item.created_at)).format('HH:mm');
    const messageUpdatedTime = dayjs(Number(item.updated_at)).format("HH:mm");

    const { settings } = useSettings()

    // Анимация подсветки при переходе к сообщению по клику на reply-блок
    const highlightAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isHighlighted) {
            highlightAnim.setValue(0);
            Animated.sequence([
                Animated.timing(highlightAnim, { toValue: 1, duration: 200, useNativeDriver: false }),
                Animated.timing(highlightAnim, { toValue: 0, duration: 1400, useNativeDriver: false }),
            ]).start();
        }
    }, [isHighlighted, highlightAnim]);

    const bubbleHighlight = {
        opacity: highlightAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }),
    };

    const renderMessageContent = (block: any, index: number, isMy: boolean) => {
        switch (block.type) {
            case blockType.Message:
                return (
                    <View key={index} style={styles.textBlockContainer}>
                        <MarkdownMessage
                            text={block.message}
                            isMyMessage={isMy}
                            myMessageColor={settings.myMessageTextColor}
                            otherMessageColor={settings.otherMessageTextColor} 
                            textSize={settings.fontSize}
                        />
                    </View>
                );
            case blockType.Sticker:
                return <StickerBlock key={index} block={block} isMyMessage={isMy}/>
            case blockType.Image:
                return <ImageMessageGallery key={index} uris={block.message} media={block.media}/>;
            case blockType.Voice:
                return <VoiceMessagePlayer key={index} uri={block.message}/>;
            case blockType.Audio:
                return <AudioMessagePlayer key={index} uris={block.message} />;
            case blockType.Ring:
                return <VideoRingPlayer key={index} uri={block.message}/>;
            case blockType.Video:
                return <VideoMessagePlayer key={index} uris={block.message} />;
            case blockType.InvestChart: {
                // Свечи, отправленные с coin-page (см. store/useSharedChartStore).
                // У старых сообщений полезной нагрузки нет — рисуем мок-график.
                const candles = Array.isArray(block.message) && block.message.length > 0
                    ? (block.message as CandleDataset[])
                    : CHAT_CHART_MOCK_DATA;

                return (
                    <InvestChartMessage
                        key={index}
                        data={candles}
                        chartType={block.chartType ?? "japanese_candles"}
                        symbol={block.symbol ?? "BTC/USDT"}
                        timeframe={block.timeframe ?? "1d"}
                    />
                );
            }
            default:
                return null;
        }
    };

    if (isSystem === true) {
        const systemText = messageBlocks.find((block: any) => block.type === blockType.Message)?.message || '';
        return (
            <View style={styles.systemMessageWrapper}>
                <View style={styles.systemMessageContainer}>
                    <Text style={styles.systemMessageText}>
                        {systemText}
                    </Text>
                </View>
            </View>
        );
    }

    const isMy = item.is_my === true;
    const timeText = item.updated_at !== "" ? `edited: ${messageUpdatedTime}` : messageTime;

    const hasMedia = messageBlocks.some((block: any) => 
        block.type === blockType.Image || block.type === blockType.Video
    );

    const getReplyPreviewText = (replyMsg: Message): string => {
        try {
            const replyBlocks: any[] = JSON.parse(replyMsg.message);
            const textBlock = replyBlocks.find((block: any) => block.type === blockType.Message);
            return textBlock?.message || 'Message';
        } catch {
            return 'Message';
        }
    };

    const getReplyMediaType = (replyMsg: Message): string | null => {
        try {
            const replyBlocks: any[] = JSON.parse(replyMsg.message);
            const mediaBlock = replyBlocks.find((block: any) => 
                block.type === blockType.Image || 
                block.type === blockType.Video || 
                block.type === blockType.Voice ||
                block.type === blockType.Audio ||
                block.type === blockType.Sticker
            );
            if (mediaBlock) {
                switch (mediaBlock.type) {
                    case blockType.Image: {
                        // Общий пул фото и видео: подпись зависит от содержимого
                        const mediaList = mediaBlock.media || [];
                        const allVideos = mediaList.length > 0 && mediaList.every((m: string) => m === 'video');
                        return allVideos ? 'video' : 'photo';
                    }
                    case blockType.Video: return 'video';
                    case blockType.Voice: return 'voice';
                    case blockType.Audio: return 'audio';
                    case blockType.Sticker: return 'sticker';
                    default: return 'media';
                }
            }
            return null;
        } catch {
            return null;
        }
    };

    return (
        <View style={[styles.messageWrapper, isMy ? styles.myMessageWrapper : styles.otherMessageWrapper]}>

            {!isMy && avatar && (
                <View style={styles.avatarContainer}>
                    <Image style={styles.avatar} source={{ uri: avatar }} />
                </View>
            )}

            <View style={[
                isMy ? styles.myMessageContainer : styles.otherMessageContainer,
                isMy && hasMedia && { width: '85%', maxWidth: '85%' }
            ]}>

                {!isMy && userName && <Text style={[styles.nickName, nickNameColor !== "" ? {color: nickNameColor} : null]}>{userName}</Text>}

                <Animated.View style={[
                    isMy ? [styles.myMessageBubble, {backgroundColor: settings.myMessageColor}] : [styles.otherMessageBubble, {backgroundColor: settings.otherMessageColor}],
                    isMy && hasMedia && { width: '100%' },
                    bubbleHighlight
                ]}>

                    {replyMessage && (
                        <TouchableOpacity
                            onPress={onReplyPress}
                            activeOpacity={onReplyPress ? 0.6 : 1}
                            disabled={!onReplyPress}
                        >
                            <View style={[styles.replyContainer, isMy ? styles.replyContainerMy : styles.replyContainerOther]}>
                                <View style={styles.replyLine} />
                                <View style={styles.replyContent}>
                                    <Text style={[styles.replySender, replyRoleColor ? { color: replyRoleColor } : { color: isMy ? 'rgba(10,12,16,0.7)' : 'rgba(241,245,249,0.7)' }]}>
                                        {replyUserName}
                                    </Text>
                                    <Text style={[styles.replyText, { color: isMy ? 'rgba(10,12,16,0.6)' : 'rgba(241,245,249,0.6)' }]} numberOfLines={2}>
                                        {getReplyMediaType(replyMessage) || getReplyPreviewText(replyMessage)}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    )}

                    {messageBlocks.map((block: any, index: number) => renderMessageContent(block, index, isMy))}

                    <View>
                        {reactions ? <ReactionList reactions={reactions}/> : null}
                        <View style={isMy ? styles.footer : styles.footer}>
                            <Text style={isMy ? styles.myTimeText : styles.otherTimeText}>
                                {timeText}
                            </Text>
                        </View>
                    </View>

                </Animated.View>
            </View>
        </View>
    );
};

MessageItemComponent.displayName = 'MessageItem';

export const MessageItem = memo(MessageItemComponent, (prevProps, nextProps) => {
    // Сравниваем все важные пропсы
    if (prevProps.isSystem !== nextProps.isSystem) return false;
    if (prevProps.item.id !== nextProps.item.id) return false;
    if (prevProps.item.message !== nextProps.item.message) return false; // ← ВАЖНО: сравниваем содержимое
    if (prevProps.item.updated_at !== nextProps.item.updated_at) return false; // ← ВАЖНО: сравниваем время обновления
    if (prevProps.userName !== nextProps.userName) return false;
    if (prevProps.avatar !== nextProps.avatar) return false;
    if (prevProps.nickNameColor !== nextProps.nickNameColor) return false;
    
    // Сравниваем реакции (глубокое сравнение)
    const prevReactions = prevProps.reactions || [];
    const nextReactions = nextProps.reactions || [];
    if (prevReactions.length !== nextReactions.length) return false;
    for (let i = 0; i < prevReactions.length; i++) {
        if (prevReactions[i].id !== nextReactions[i]?.id) return false;
    }
    
    // Сравниваем reply сообщение
    if (prevProps.replyMessage?.id !== nextProps.replyMessage?.id) return false;
    if (prevProps.replyMessage?.message !== nextProps.replyMessage?.message) return false;
    
    // Сравниваем подсветку (переход по reply)
    if (prevProps.isHighlighted !== nextProps.isHighlighted) return false;
    
    return true;
});


MessageItem.displayName = 'Memo(MessageItem)';

const styles = StyleSheet.create({
    messageWrapper: {
        marginVertical: 4,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    myMessageWrapper: {
        justifyContent: 'flex-end',
    },
    otherMessageWrapper: {
        justifyContent: 'flex-start',
    },
    systemMessageWrapper: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    systemMessageContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 12,
        maxWidth: '80%',
    },
    systemMessageText: {
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: 12,
        fontFamily: "MyCustomFont",
        textAlign: 'center',
        fontWeight: '400',
        letterSpacing: 0.3,
    },
    // Стили для reply
    replyContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 6,
        paddingBottom: 6,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    replyContainerMy: {
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    replyContainerOther: {
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    replyLine: {
        width: 3,
        height: '100%',
        minHeight: 30,
        backgroundColor: '#5b7cfa',
        borderRadius: 2,
        marginRight: 8,
    },
    replyContent: {
        flex: 1,
    },
    replySender: {
        fontSize: 11,
        fontFamily: "MyCustomFont",
        fontWeight: '600',
        marginBottom: 2,
    },
    replyText: {
        fontSize: 13,
        fontFamily: "MyCustomFont",
        opacity: 0.8,
    },
    avatarContainer: {
        marginRight: 8,
        marginTop: 2,
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    nickName: {
        color: '#f1f5f9',
        fontFamily: "MyCustomFont",
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
        marginLeft: 4,
    },
    myMessageContainer: {
        maxWidth: '90%',
        minWidth: '25%',
        alignSelf: 'flex-end',
    },
    otherMessageContainer: {
        maxWidth: '90%',
        minWidth: '25%',
        flex: 1,
        alignSelf: 'flex-start',
    },
    myMessageBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
        borderTopRightRadius: 4,
        borderBottomRightRadius: 4,
    },
    otherMessageBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
        borderTopLeftRadius: 4,
        borderBottomLeftRadius: 4,
    },
    myMessageText: {
        lineHeight: 22,
        letterSpacing: 0.1,
        flexWrap: 'wrap',
        fontWeight: '400',
    },
    otherMessageText: {
        lineHeight: 22,
        letterSpacing: 0.1,
        flexWrap: 'wrap',
        fontWeight: '400',
    },
    textBlockContainer: {
        width: '100%',
        marginBottom: 2,
    },
    voiceMessageMy: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
    },
    voiceMessageOther: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
    },
    waveContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        height: 20,
    },
    waveBar: {
        width: 2,
        borderRadius: 1,
    },
    waveBarMy: {
        backgroundColor: '#0a0c10',
    },
    waveBarOther: {
        backgroundColor: '#f1f5f9',
    },
    videoMessageMy: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
    },
    videoMessageOther: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
    },
    videoIconMy: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(10, 12, 16, 0.1)',
    },
    videoIconOther: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    playIcon: {
        fontSize: 13,
        color: '#0a0c10',
        marginLeft: 1,
    },
    playIconOther: {
        color: '#f1f5f9',
    },
    videoDuration: {
        fontSize: 12,
        color: 'rgba(10, 12, 16, 0.6)',
        marginTop: 1,
    },
    videoDurationOther: {
        color: 'rgba(241, 245, 249, 0.6)',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-end',
        marginTop: 4,
    },
    myTimeText: {
        fontSize: 10,
        fontFamily: "MyCustomFont",
        color: 'rgba(10, 12, 16, 0.5)',
        fontWeight: '500',
    },
    otherTimeText: {
        fontSize: 10,
        fontFamily: "MyCustomFont",
        color: 'rgba(241, 245, 249, 0.45)',
        fontWeight: '400',
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    checkMark: {
        fontSize: 12,
        color: 'rgba(10, 12, 16, 0.5)',
        fontWeight: '400',
    },
    checkMarkSecond: {
        marginLeft: -3,
    },
});
