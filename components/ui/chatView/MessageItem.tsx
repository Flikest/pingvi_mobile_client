import dayjs from "dayjs";
import React, { memo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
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

const MessageItemComponent = ({ item, userName, avatar, reactions }: { item: any, userName?: string, avatar?: string, reactions?: any[] }) => {
    const messageBlocks: any[] = JSON.parse(item.message);
    const messageTime = dayjs(Number(item.created_at)).format('HH:mm');
    const messageUpdatedTime = dayjs(Number(item.updated_at)).format("HH:mm");

    const { settings } = useSettings()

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
                return <ImageMessageGallery key={index} uris={block.message}/>;
            case blockType.Voice:
                return <VoiceMessagePlayer key={index} uri={block.message}/>;
            case blockType.Audio:
                return <AudioMessagePlayer key={index} uris={block.message} />;
            case blockType.Ring:
                return <VideoRingPlayer key={index} uri={block.message}/>;
            case blockType.Video:
                return <VideoMessagePlayer key={index} uris={block.message} />;
            case blockType.InvestChart:
                return <InvestChartMessage key={index} data={CHAT_CHART_MOCK_DATA} chartType={"japanese_candles"}/>
            default:
                return null;
        }
    };

    const isMy = item.is_my === true;
    const timeText = item.updated_at !== "" ? `edited: ${messageUpdatedTime}` : messageTime;

    const hasMedia = messageBlocks.some((block: any) => 
        block.type === blockType.Image || block.type === blockType.Video
    );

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

                {!isMy && userName && <Text style={styles.nickName}>{userName}</Text>}

                <View style={[
                    isMy ? [styles.myMessageBubble, {backgroundColor: settings.myMessageColor}] : [styles.otherMessageBubble, {backgroundColor: settings.otherMessageColor}],
                    isMy && hasMedia && { width: '100%' }
                ]}>

                    {messageBlocks.map((block: any, index: number) => renderMessageContent(block, index, isMy))}

                    <View>
                        {reactions ? <ReactionList reactions={reactions}/> : null}
                        <View style={isMy ? styles.footer : styles.footer}>
                            <Text style={isMy ? styles.myTimeText : styles.otherTimeText}>
                                {timeText}
                            </Text>
                        </View>
                    </View>

                </View>
            </View>
        </View>
    );
};

MessageItemComponent.displayName = 'MessageItem';

export const MessageItem = memo(MessageItemComponent, (prevProps, nextProps) => {
  if (prevProps.item.id !== nextProps.item.id) return false;
  if (prevProps.userName !== nextProps.userName) return false;
  if (prevProps.avatar !== nextProps.avatar) return false;
  if (prevProps.reactions !== nextProps.reactions) return false;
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
        alignSelf: 'flex-end',
    },
    otherMessageContainer: {
        maxWidth: '90%',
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
