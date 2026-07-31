import React from "react";
import { Linking, StyleSheet, Text } from "react-native";
import { EnrichedMarkdownText } from 'react-native-enriched-markdown';

export const MarkdownMessage = ({ text, isMyMessage }: { text: string, isMyMessage: boolean }) => {
    if (!text || text.trim() === '') {
        return <Text style={[styles.messageText, isMyMessage ? styles.myMessageText : styles.otherMessageText]}>Empty message</Text>;
    }

    const markdownStyles = {
        body: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            fontSize: 15,
            lineHeight: 35,
        },
        heading1: {
            fontFamily: "MyCustomFont",
            fontSize: 24,
            fontWeight: 'bold' as const,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            marginBottom: 8,
        },
        heading2: {
            fontFamily: "MyCustomFont",
            fontSize: 20,
            fontWeight: 'bold' as const,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            marginBottom: 6,
        },
        heading3: {
            fontFamily: "MyCustomFont",
            fontSize: 18,
            fontWeight: 'bold' as const,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            marginBottom: 4,
        },
        paragraph: {
            fontFamily: "MyCustomFont",
            marginTop: 0,
            marginBottom: 4,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
        },
        strong: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            fontWeight: 'bold' as const,
        },
        em: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            fontStyle: 'italic' as const,
        },
        s: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            textDecorationLine: 'line-through' as const,
        },
        inlineCode: {
            backgroundColor: isMyMessage ? 'rgba(10, 12, 16, 0.1)' : 'rgba(255, 255, 255, 0.1)',
            paddingHorizontal: 4,
            paddingVertical: 2,
            borderRadius: 4,
            fontFamily: 'monospace',
            fontSize: 13,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
        },
        list: {
            fontFamily: "MyCustomFont",
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            marginTop: 0,
            marginBottom: 0,
        },
        link: {
            fontFamily: "MyCustomFont",
            color: '#4ecdc4',
            textDecorationLine: 'underline' as const,
        },
    };

    // Просто передаем текст в Markdown компонент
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
        fontSize: 15,
        lineHeight: 22,
        flexWrap: 'wrap',
    },
    myMessageText: {
        color: '#0a0c10',
    },
    otherMessageText: {
        color: '#0a0c10',
    },
});
