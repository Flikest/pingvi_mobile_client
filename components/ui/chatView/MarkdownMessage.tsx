// MarkdownMessage.tsx
import React, { JSX } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { EnrichedMarkdownText, MarkdownStyle } from 'react-native-enriched-markdown';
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

  // Базовые стили для Markdown.
  // ВАЖНО: react-native-enriched-markdown использует СВОЮ схему ключей
  // (paragraph, h1-h6, code, strikethrough, ...), а НЕ схему react-native-markdown-display
  // (body, heading1, inlineCode, s). Неизвестные ключи библиотека молча игнорирует
  // и подставляет дефолтные цвета, из-за чего markdown-элементы не получали
  // цвет текста из настроек пользователя.
  const textColor = isMyMessage ? myMessageColor : otherMessageColor;

  const markdownStyles: MarkdownStyle = {
    paragraph: {
      fontFamily: "MyCustomFont",
      color: textColor,
      fontSize: textSize,
      lineHeight: 35,
      marginTop: 0,
      marginBottom: 4,
    },
    h1: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 11,
      fontWeight: 'bold',
      color: textColor,
      lineHeight: Math.round((textSize + 11) * 1.25),
      marginTop: 0,
      marginBottom: 8,
    },
    h2: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 7,
      fontWeight: 'bold',
      color: textColor,
      lineHeight: Math.round((textSize + 7) * 1.25),
      marginTop: 0,
      marginBottom: 6,
    },
    h3: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 5,
      fontWeight: 'bold',
      color: textColor,
      lineHeight: Math.round((textSize + 5) * 1.25),
      marginTop: 0,
      marginBottom: 4,
    },
    h4: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 3,
      fontWeight: 'bold',
      color: textColor,
      lineHeight: Math.round((textSize + 3) * 1.25),
      marginTop: 0,
      marginBottom: 4,
    },
    h5: {
      fontFamily: "MyCustomFont",
      fontSize: textSize + 1,
      fontWeight: 'bold',
      color: textColor,
      lineHeight: Math.round((textSize + 1) * 1.25),
      marginTop: 0,
      marginBottom: 4,
    },
    h6: {
      fontFamily: "MyCustomFont",
      fontSize: textSize,
      fontWeight: 'bold',
      color: textColor,
      lineHeight: 35,
      marginTop: 0,
      marginBottom: 4,
    },
    strong: {
      fontFamily: "MyCustomFont",
      color: textColor,
      fontWeight: 'bold',
    },
    em: {
      fontFamily: "MyCustomFont",
      color: textColor,
      fontStyle: 'italic',
    },
    // color = цвет линии зачёркивания; текст наследует paragraph
    strikethrough: {
      color: textColor,
    },
    underline: {
      color: textColor,
    },
    // inline-код (в старом коде был ключ inlineCode — он игнорировался)
    code: {
      fontFamily: 'monospace',
      fontSize: textSize - 2,
      color: textColor,
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
      borderColor: 'transparent',
    },
    list: {
      fontFamily: "MyCustomFont",
      color: textColor,
      fontSize: textSize,
      bulletColor: textColor,
      markerColor: textColor,
      markerFontWeight: '500',
      marginTop: 0,
      marginBottom: 0,
    },
    link: {
      fontFamily: "MyCustomFont",
      color: '#4ecdc4',
      underline: true,
    },
    blockquote: {
      color: textColor,
      fontFamily: "MyCustomFont",
      fontSize: textSize,
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)',
      borderColor: '#4ecdc4',
      borderWidth: 3,
      gapWidth: 12,
      marginTop: 0,
      marginBottom: 4,
    },
    codeBlock: {
      fontFamily: 'monospace',
      fontSize: textSize - 2,
      color: textColor,
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)',
      borderColor: 'transparent',
      borderRadius: 8,
      borderWidth: 0,
      padding: 10,
      marginTop: 0,
      marginBottom: 4,
    },
    // --- элементы, которые раньше вообще не стилизировались ---
    table: {
      color: textColor,
      headerTextColor: textColor,
      headerBackgroundColor: isMyMessage ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
      rowEvenBackgroundColor: 'transparent',
      rowOddBackgroundColor: isMyMessage ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)',
      borderColor: isMyMessage ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)',
      fontFamily: "MyCustomFont",
      fontSize: textSize,
    },
    math: {
      color: textColor,
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)',
    },
    inlineMath: {
      color: textColor,
    },
    taskList: {
      borderColor: textColor,
      checkedTextColor: textColor,
      checkmarkColor: textColor,
    },
    highlight: {
      color: textColor,
      backgroundColor: isMyMessage ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
    },
    spoiler: {
      color: textColor,
    },
    thematicBreak: {
      color: isMyMessage ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)',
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
