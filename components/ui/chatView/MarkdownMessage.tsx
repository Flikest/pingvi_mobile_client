// MarkdownMessage.tsx
import React, { JSX } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { EnrichedMarkdownText } from 'react-native-enriched-markdown';
import { OpenGraphPreview } from './OpenGraphPreview';

// Вспомогательная функция для извлечения URL из текста
const extractUrls = (text: string): string[] => {
  const urlRegex = /https?:\/\/[^\s<>"'\]]+/g;
  const matches = text.match(urlRegex);
  if (!matches) return [];
  
  // Фильтруем дубликаты и удаляем trailing punctuation
  return Array.from(new Set(matches.map(url => url.replace(/[.,;:!?)]+$/, ''))));
};

export const MarkdownMessage = ({ 
  text, 
  isMyMessage, 
  myMessageColor, 
  otherMessageColor, 
  textSize 
}: { 
  text: string, 
  isMyMessage: boolean, 
  myMessageColor: string, 
  otherMessageColor: string, 
  textSize: number 
}) => {
  if (!text || text.trim() === '') {
    return (
      <Text 
        style={[
          styles.messageText, 
          {color: isMyMessage ? myMessageColor : otherMessageColor}, 
          {fontSize: textSize}
        ]}
      />
    );
  }

  const urls = extractUrls(text);
  const hasUrls = urls.length > 0;

  // Базовые стили для Markdown
  const markdownStyles = {
    body: {
      fontFamily: "MyCustomFont",
      color: isMyMessage ? myMessageColor : otherMessageColor,
      fontSize: textSize,
      lineHeight: 35,
    },
    heading1: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 11,
      fontWeight: 'bold' as const,
      color: isMyMessage ? myMessageColor : otherMessageColor,
      marginBottom: 8,
    },
    heading2: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 7,
      fontWeight: 'bold' as const,
      color: isMyMessage ? myMessageColor : otherMessageColor,
      marginBottom: 6,
    },
    heading3: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 5,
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
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
      paddingHorizontal: 4,
      paddingVertical: 2,
      borderRadius: 4,
      fontFamily: 'monospace',
      fontSize: textSize - 2,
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
    blockquote: {
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)',
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderLeftWidth: 3,
      borderLeftColor: '#4ecdc4',
      marginVertical: 4,
    },
    codeBlock: {
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)',
      padding: 10,
      borderRadius: 8,
      fontFamily: 'monospace',
      fontSize: textSize - 2,
      color: isMyMessage ? myMessageColor : otherMessageColor,
    },
  };

  // Если есть URL, рендерим с Open Graph превью
  if (hasUrls) {
    const parts: JSX.Element[] = [];
    let remainingText = text;
    
    urls.forEach((url, index) => {
      const urlIndex = remainingText.indexOf(url);
      if (urlIndex > -1) {
        // Добавляем текст перед URL
        if (urlIndex > 0) {
          const textBefore = remainingText.substring(0, urlIndex);
          if (textBefore.trim()) {
            parts.push(
              <EnrichedMarkdownText
                key={`text-${index}`}
                flavor="github"
                markdown={textBefore}
                markdownStyle={markdownStyles}
                onLinkPress={({ url }) => Linking.openURL(url)}
              />
            );
          }
        }

        // Добавляем Open Graph превью
        parts.push(
          <OpenGraphPreview
            key={`og-${index}`}
            url={url}
            isMyMessage={isMyMessage}
            myMessageColor={myMessageColor}
            otherMessageColor={otherMessageColor}
            textSize={textSize}
          />
        );

        // Обновляем оставшийся текст
        remainingText = remainingText.substring(urlIndex + url.length);
      }
    });

    // Добавляем оставшийся текст
    if (remainingText.trim()) {
      parts.push(
        <EnrichedMarkdownText
          key="text-end"
          flavor="github"
          markdown={remainingText}
          markdownStyle={markdownStyles}
          onLinkPress={({ url }) => Linking.openURL(url)}
        />
      );
    }

    return <View style={styles.container}>{parts}</View>;
  }

  // Если URL нет, рендерим обычный Markdown
  return (
    <EnrichedMarkdownText
      flavor="github"
      markdown={text}
      markdownStyle={markdownStyles}
      onLinkPress={({ url }) => Linking.openURL(url)}
      onTaskListItemPress={({ index, checked, text }) => {
        console.log(`Task ${index}: ${checked ? 'checked' : 'unchecked'} - ${text}`);
      }}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  messageText: {
    fontFamily: "MyCustomFont",
    lineHeight: 35,
    flexWrap: 'wrap',
  },
});
