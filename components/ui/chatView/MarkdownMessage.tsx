import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Markdown from 'react-native-markdown-display';
import { MessageType } from "./types";

export const MarkdownMessage = ({ text, isMyMessage }: { text: string, isMyMessage: boolean }) => {
    if (!text || text.trim() === '') {
        return <Text style={[styles.messageText, isMyMessage ? styles.myMessageText : styles.otherMessageText]}>Empty message</Text>;
    }

    const markdownStyles = {
        body: {
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            fontSize: 15,
            margin: 0,
            padding: 0,
            lineHeight: 35,
            fontFamily: 'MyCustomFont',
        },
        paragraph: {
          marginTop: 0,
          marginBottom: 4,
        },
        strong: {
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            fontWeight: '600' as const,
        },
        textgroup: {
          marginTop: 0,
          marginBottom: 0,
        },
        bullet_list: {
          marginTop: 0,
          marginBottom: 0,
          color: isMyMessage ? '#0a0c10' : '#f1f5f9',
        },
        ordered_list: {
          marginTop: 0,
          marginBottom: 0,
          color: isMyMessage ? '#0a0c10' : '#f1f5f9',
        },
        em: {
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            fontStyle: 'italic' as const,
        },
        s: {
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            textDecorationLine: 'line-through' as const,
        },
        code_inline: {
            backgroundColor: isMyMessage ? 'rgba(10, 12, 16, 0.1)' : 'rgba(255, 255, 255, 0.1)',
            paddingHorizontal: 4,
            paddingVertical: 2,
            borderRadius: 4,
            fontFamily: 'monospace',
            fontSize: 13,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
        },
        code_block: {
            backgroundColor: isMyMessage ? 'rgba(10, 12, 16, 0.1)' : 'rgba(255, 255, 255, 0.05)',
            padding: 8,
            borderRadius: 6,
            fontFamily: 'monospace',
            fontSize: 13,
            color: isMyMessage ? '#0a0c10' : '#f1f5f9',
            borderWidth: 1,
            borderColor: isMyMessage ? 'rgba(10, 12, 16, 0.1)' : 'rgba(255, 255, 255, 0.05)',
        },
        link: {
            color: '#4ecdc4',
            textDecorationLine: 'underline' as const,
        },
    };

    try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
            return (
                <View>
                    {parsed.map((block: any, index: number) => {
                        if (block.type === "text" || block.type === MessageType.Message) {
                            return (
                                <Markdown
                                    key={index}
                                    style={markdownStyles}
                                >
                                    {block.message}
                                </Markdown>
                            );
                        }
                        return null;
                    })}
                </View>
            );
        }
    } catch (e) {}

    return (
        <Markdown style={markdownStyles}>
            {text}
        </Markdown>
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
