import { Message } from "@/dto/messages";
import dayjs from "dayjs";
import React, { memo, useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CandleDataset } from "../../../dto/dto";
import { useSettings } from "../../../hooks/useSettings";
import { CHAT_CHART_MOCK_DATA } from "../../../utils/mockData";
import { parseMessageBlocks } from "../../../utils/parseMessageBlocks";
import AudioMessagePlayer from "./AudioMesagePlayer";
import FileBlock from "./FileBlock";
import ImageMessageGallery from "./ImageMessageGallery";
import { InvestChartMessage } from "./InvestChartMessage";
import { MarkdownMessage } from "./MarkdownMessage";
import VoiceMessagePlayer from "./PlaySound";
import { ReactionList } from "./ReactionList";
import { StickerBlock } from "./StickerBlock";
import { blockType } from "./types";
import VideoRingPlayer from "./VideoRingPlayer";

type MessageItemProps = {
    item: Message;
    userName?: string;
    avatar?: string;
    reactions?: any[];
    nickNameColor: string;
    isSystem: boolean;
    replyMessage: Message | null;
    replyUserName: string | null;
    replyRoleColor: string | null;
    isHighlighted?: boolean;
    onReplyPress?: () => void;
};

// Zero-time из Go (time.Time{}) приходит как "0001-01-01T00:00:00Z".
// Считаем такое значение (а также null/undefined/пустую строку/невалидную дату) отсутствующим.
const isValidDate = (v?: string | null): boolean => {
    if (!v || v === "0001-01-01T00:00:00Z") return false;
    const d = dayjs(v);
    return d.isValid() && d.year() > 1;
};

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
}: MessageItemProps) => {
    // Безопасный парсинг: не падаем на undefined / невалидном JSON
    const messageBlocks = parseMessageBlocks<any>(item.message);

    // created_at / updated_at приходят ISO-строками — Number() тут даёт NaN,
    // поэтому передаём строку в dayjs напрямую.
    const createdDate = dayjs(item.created_at);
    const messageTime = createdDate.isValid() ? createdDate.format("HH:mm") : "";

    // Сообщение считается отредактированным только если updated_at реально
    // больше created_at (и обе даты валидны). Zero-time и пустые значения игнорируем.
    const isEdited =
        isValidDate(item.updated_at) &&
        createdDate.isValid() &&
        dayjs(item.updated_at).valueOf() > createdDate.valueOf();

    const messageUpdatedTime = isEdited ? dayjs(item.updated_at).format("HH:mm") : "";
    const timeText = isEdited ? `edited: ${messageUpdatedTime}` : messageTime;

    const { settings } = useSettings();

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

    const renderMessageContent = (block: any, index: number, isMy: boolean, onlyText: boolean) => {
        switch (block.type) {
            case blockType.Message:
                return (
                    <View key={index} style={styles.textBlockContainer}>
                        {onlyText ? (
                            // Только текст — время встроено справа.
                            // Строка сжимается по контенту, marginLeft:'auto' прижимает время вправо
                            // и при коротком тексте, и при переносе на новую строку.
                            <View style={styles.textWithTimeRow}>
                                <View style={styles.textFlex}>
                                    <MarkdownMessage
                                        text={block.message}
                                        isMyMessage={isMy}
                                        myMessageColor={settings.myMessageTextColor}
                                        otherMessageColor={settings.otherMessageTextColor}
                                        textSize={settings.fontSize}
                                    />
                                </View>
                                <Text style={[styles.timeInline, isMy ? styles.myTimeInline : styles.otherTimeInline]}>
                                    {timeText}
                                </Text>
                            </View>
                        ) : (
                            <MarkdownMessage
                                text={block.message}
                                isMyMessage={isMy}
                                myMessageColor={settings.myMessageTextColor}
                                otherMessageColor={settings.otherMessageTextColor}
                                textSize={settings.fontSize}
                            />
                        )}
                    </View>
                );
            case blockType.Sticker:
                return <StickerBlock key={index} block={block} isMyMessage={isMy} />;
            case blockType.Image:
                return <ImageMessageGallery key={index} uris={block.message} media={block.media} />;
            case blockType.Voice:
                return <VoiceMessagePlayer key={index} uri={block.message} />;
            case blockType.Audio:
                return <AudioMessagePlayer key={index} uris={block.message} />;
            case blockType.File:
                return <FileBlock key={index} block={block} isMyMessage={isMy} />;
            case blockType.Ring:
                return <VideoRingPlayer key={index} uri={block.message} />;
            case blockType.Video:
                // Раньше видео-блок рендерился как null → невидимые сообщения
                return <VideoRingPlayer key={index} uri={block.message} />;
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
        // 1) по blockType.Message
        // 2) любой блок с непустым .message
        // 3) сырая строка item.message (если это не JSON-массив блоков)
        let systemText =
            messageBlocks.find((block: any) => block.type === blockType.Message)?.message
            ?? messageBlocks.find(
                (block: any) => typeof block?.message === 'string' && block.message.trim().length > 0
            )?.message
            ?? '';

        if (!systemText && typeof item.message === 'string' && item.message.trim().length > 0) {
            // если это не JSON, а просто текст
            if (!item.message.trim().startsWith('[') && !item.message.trim().startsWith('{')) {
                systemText = item.message;
            }
        }

        // не рендерим пустой бабл
        if (!systemText) return null;

        return (
            <View style={styles.systemMessageWrapper}>
                <View style={styles.systemMessageContainer}>
                    <Text style={styles.systemMessageText}>{systemText}</Text>
                </View>
            </View>
        );
    }


    const isMy = item.is_my === true;

    const hasMedia = messageBlocks.some((block: any) =>
        block.type === blockType.Image || block.type === blockType.Video
    );

    // Сообщение состоит только из одного текстового блока — время встроим в текст
    const onlyTextMessage =
        messageBlocks.length === 1 && messageBlocks[0]?.type === blockType.Message;

    const getReplyPreviewText = (replyMsg: Message): string => {
        const replyBlocks = parseMessageBlocks<any>(replyMsg.message);
        const textBlock = replyBlocks.find((block: any) => block.type === blockType.Message);
        return textBlock?.message || 'Message';
    };

    const getReplyMediaType = (replyMsg: Message): string | null => {
        const replyBlocks = parseMessageBlocks<any>(replyMsg.message);
        const mediaBlock = replyBlocks.find((block: any) =>
            block.type === blockType.Image ||
            block.type === blockType.Video ||
            block.type === blockType.Voice ||
            block.type === blockType.Audio ||
            block.type === blockType.Sticker
        );
        if (!mediaBlock) return null;

        switch (mediaBlock.type) {
            case blockType.Image: {
                // Общий пул фото и видео: подпись зависит от содержимого
                const mediaList: string[] = mediaBlock.media || [];
                const allVideos = mediaList.length > 0 && mediaList.every((m: string) => m === 'video');
                return allVideos ? 'video' : 'photo';
            }
            case blockType.Video: return 'video';
            case blockType.Voice: return 'voice';
            case blockType.Audio: return 'audio';
            case blockType.Sticker: return 'sticker';
            default: return 'media';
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
                isMy && hasMedia && { width: '85%', maxWidth: '85%' },
            ]}>

                {!isMy && userName && (
                    <Text style={[styles.nickName, nickNameColor !== "" ? { color: nickNameColor } : null]}>
                        {userName}
                    </Text>
                )}

                <Animated.View style={[
                    isMy
                        ? [styles.myMessageBubble, { backgroundColor: settings.myMessageColor }]
                        : [styles.otherMessageBubble, { backgroundColor: settings.otherMessageColor }],
                    isMy && hasMedia && { width: '100%' },
                    onlyTextMessage && styles.bubbleCompact,
                    bubbleHighlight,
                ]}>

                    {replyMessage && (
                        <TouchableOpacity
                            onPress={onReplyPress}
                            activeOpacity={onReplyPress ? 0.6 : 1}
                            disabled={!onReplyPress}
                        >
                            <View style={[styles.replyContainer, isMy ? styles.replyContainerMy : styles.replyContainerOther]}>
                                <View style={[styles.replyLine, { backgroundColor: replyRoleColor || '#5b7cfa' }]} />
                                <View style={styles.replyContent}>
                                    <Text style={[
                                        styles.replySender,
                                        replyRoleColor
                                            ? { color: replyRoleColor }
                                            : { color: isMy ? 'rgba(10,12,16,0.85)' : 'rgba(241,245,249,0.9)' },
                                    ]}>
                                        {replyUserName}
                                    </Text>
                                    <Text
                                        style={[
                                            styles.replyText,
                                            { color: isMy ? 'rgba(10,12,16,0.65)' : 'rgba(241,245,249,0.65)' },
                                        ]}
                                        numberOfLines={2}
                                    >
                                        {getReplyMediaType(replyMessage) || getReplyPreviewText(replyMessage)}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    )}

                    {messageBlocks.map((block: any, index: number) =>
                        renderMessageContent(block, index, isMy, onlyTextMessage)
                    )}

                    <View>
                        {reactions ? <ReactionList reactions={reactions} /> : null}
                        {!onlyTextMessage && (
                            <View style={styles.footer}>
                                <Text style={isMy ? styles.myTimeText : styles.otherTimeText}>
                                    {timeText}
                                </Text>
                            </View>
                        )}
                    </View>

                </Animated.View>
            </View>
        </View>
    );
};

MessageItemComponent.displayName = 'MessageItem';

export const MessageItem = memo(MessageItemComponent, (prevProps, nextProps) => {
    if (prevProps.isSystem !== nextProps.isSystem) return false;
    if (prevProps.item.id !== nextProps.item.id) return false;
    if (prevProps.item.message !== nextProps.item.message) return false;
    if (prevProps.item.updated_at !== nextProps.item.updated_at) return false;
    if (prevProps.userName !== nextProps.userName) return false;
    if (prevProps.avatar !== nextProps.avatar) return false;
    if (prevProps.nickNameColor !== nextProps.nickNameColor) return false;

    // Реакции
    const prevReactions = prevProps.reactions || [];
    const nextReactions = nextProps.reactions || [];
    if (prevReactions.length !== nextReactions.length) return false;
    for (let i = 0; i < prevReactions.length; i++) {
        if (prevReactions[i].id !== nextReactions[i]?.id) return false;
    }

    // Reply
    if (prevProps.replyMessage?.id !== nextProps.replyMessage?.id) return false;
    if (prevProps.replyMessage?.message !== nextProps.replyMessage?.message) return false;

    // Подсветка
    if (prevProps.isHighlighted !== nextProps.isHighlighted) return false;

    return true;
});

MessageItem.displayName = 'Memo(MessageItem)';

const styles = StyleSheet.create({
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
    systemMessageWrapper: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
    },
    systemMessageContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.07)',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 14,
        maxWidth: '80%',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    systemMessageText: {
        color: 'rgba(255, 255, 255, 0.55)',
        fontSize: 12,
        fontFamily: "MyCustomFont",
        textAlign: 'center',
        fontWeight: '500',
        letterSpacing: 0.3,
    },
    replyContainer: {
        flexDirection: 'row',
        alignItems: 'stretch',
        marginBottom: 8,
        paddingBottom: 8,
        paddingHorizontal: 8,
        paddingTop: 6,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    replyContainerMy: {
        backgroundColor: 'rgba(0,0,0,0.06)',
    },
    replyContainerOther: {
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    replyLine: {
        width: 3,
        borderRadius: 2,
        marginRight: 8,
        minHeight: 28,
    },
    replyContent: {
        flex: 1,
        justifyContent: 'center',
    },
    replySender: {
        fontSize: 11,
        fontFamily: "MyCustomFont",
        fontWeight: '700',
        marginBottom: 2,
        letterSpacing: 0.2,
    },
    replyText: {
        fontSize: 12.5,
        fontFamily: "MyCustomFont",
        fontWeight: '400',
        lineHeight: 16,
    },
    avatarContainer: {
        marginRight: 8,
        marginBottom: 2,
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.15)',
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    nickName: {
        color: '#f1f5f9',
        fontFamily: "MyCustomFont",
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 4,
        marginLeft: 6,
        letterSpacing: 0.2,
    },
    myMessageContainer: {
        maxWidth: '88%',
        minWidth: '20%',
        alignSelf: 'flex-end',
    },
    otherMessageContainer: {
        maxWidth: '88%',
        minWidth: '20%',
        alignSelf: 'flex-start',
    },
    myMessageBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        borderBottomRightRadius: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.12,
        shadowRadius: 2,
        elevation: 2,
    },
    otherMessageBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        borderBottomLeftRadius: 6,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.06)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    },
    // Компактный пузырь для сообщений только из текста
    bubbleCompact: {
        paddingBottom: 8,
    },
    textBlockContainer: {
        // Без width:'100%' — контейнер сжимается по контенту,
        // иначе пузырь всегда растягивается на всю ширину
        alignSelf: 'flex-start',
    },
    // Строка «текст + время». Без width:'100%' — сжимается по контенту.
    // alignSelf:'flex-start' не даёт родителю растянуть строку.
    textWithTimeRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        flexWrap: 'wrap',
        alignSelf: 'flex-start',
    },
    textFlex: {
        flexShrink: 1,
        // maxWidth не задаём — текст сжимается естественно
    },
    // Встроенное время: marginLeft:'auto' прижимает вправо при переносе,
    // а при коротком тексте просто встаёт рядом с ним
    timeInline: {
        marginLeft: 'auto',
        paddingLeft: 8,
        paddingBottom: 1,
        fontSize: 10,
        fontFamily: "MyCustomFont",
        fontWeight: '500',
        letterSpacing: 0.2,
        alignSelf: 'flex-end',
    },
    myTimeInline: {
        color: 'rgba(10, 12, 16, 0.45)',
    },
    otherTimeInline: {
        color: 'rgba(241, 245, 249, 0.5)',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-end',
        marginTop: 5,
        paddingLeft: 4,
    },
    myTimeText: {
        fontSize: 10,
        fontFamily: "MyCustomFont",
        color: 'rgba(10, 12, 16, 0.45)',
        fontWeight: '500',
        letterSpacing: 0.2,
    },
    otherTimeText: {
        fontSize: 10,
        fontFamily: "MyCustomFont",
        color: 'rgba(241, 245, 249, 0.5)',
        fontWeight: '500',
        letterSpacing: 0.2,
    },
});
