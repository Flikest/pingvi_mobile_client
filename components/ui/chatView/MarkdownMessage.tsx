import React from "react";
import { Linking, StyleSheet, Text } from "react-native";
import { EnrichedMarkdownText } from 'react-native-enriched-markdown';

export const MarkdownMessage = ({ text, isMyMessage, myMessageColor, otherMessageColor, textSize }: { text: string, isMyMessage: boolean, myMessageColor: string, otherMessageColor: string, textSize: number }) => {
    if (!text || text.trim() === '') {
        return <Text style={[styles.messageText, {color: isMyMessage? myMessageColor : otherMessageColor}, {fontSize: textSize}]}>Empty message</Text>;
    }

    const markdownStyles = {
        body: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? myMessageColor : otherMessageColor,
            fontSize: textSize,
            lineHeight: 35,
        },
        heading1: {
            fontFamily: "MyCustomFont",
            fontSize: textSize+11,
            fontWeight: 'bold' as const,
            color: isMyMessage ? myMessageColor : otherMessageColor,
            marginBottom: 8,
        },
        heading2: {
            fontFamily: "MyCustomFont",
            fontSize: textSize+7,
            fontWeight: 'bold' as const,
            color: isMyMessage ? myMessageColor : otherMessageColor,
            marginBottom: 6,
        },
        heading3: {
            fontFamily: "MyCustomFont",
            fontSize: textSize+5,
            fontWeight: 'bold' as const,
            color: isMyMessage ? myMessageColor : otherMessageColor,
            marginBottom: 4,
        },
        paragraph: {
            fontFamily: "MyCustomFont",
            fontSize: textSize,
            marginTop: 0,
            marginBottom: 4,
            color: isMyMessage ? myMessageColor : otherMessageColor,
        },
        strong: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? myMessageColor : otherMessageColor,
            fontWeight: 'bold' as const,
        },
        em: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? myMessageColor : otherMessageColor,
            fontStyle: 'italic' as const,
        },
        s: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? myMessageColor : otherMessageColor,
            textDecorationLine: 'line-through' as const,
        },
        inlineCode: {
            backgroundColor: isMyMessage ? 'rgba(10, 12, 16, 0.1)' : 'rgba(255, 255, 255, 0.1)',
            paddingHorizontal: 4,
            paddingVertical: 2,
            borderRadius: 4,
            fontFamily: 'monospace',
            fontSize: textSize,
            color: isMyMessage ? myMessageColor : otherMessageColor,
        },
        list: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? myMessageColor : otherMessageColor,
            marginTop: 0,
            marginBottom: 0,
        },
        link: {
            fontFamily: "MyCustomFont",
            color: '#4ecdc4',
            textDecorationLine: 'underline' as const,
        },
    };

    return (
        <EnrichedMarkdownText
            flavor="github"
            markdown={text}
            markdownStyle={markdownStyles}
            onLinkPress={({ url }) => Linking.openURL(url)}
            onTaskListItemPress={({ index, checked, text }) => {
                console.log(
                    `Task ${index}: ${checked ? 'checked' : 'unchecked'} - ${text}`
                );
            }}
        />
    );
};

const styles = StyleSheet.create({
    codeBlockContainer: {
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderRadius: 8,
        padding: 10,
        marginVertical: 4,
        overflow: 'hidden',
        borderLeftWidth: 3,
        borderLeftColor: 'rgba(78, 205, 196, 0.5)',
    },
    voiceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
    },
    videoContainer: {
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
    videoIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    videoIconMy: {
        backgroundColor: 'rgba(10, 12, 16, 0.1)',
        borderColor: 'rgba(10, 12, 16, 0.06)',
    },
    videoIconOther: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderColor: 'rgba(255, 255, 255, 0.03)',
    },
    playIcon: {
        fontSize: 13,
        color: '#0a0c10',
        marginLeft: 1,
    },
    playIconOther: {
        color: '#f1f5f9',
    },
    messageText: {
        fontFamily: "MyCustomFont",
        lineHeight: 35,
        flexWrap: 'wrap',
    },
});
