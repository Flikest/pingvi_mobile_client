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

// Эвристика «однострочное сообщение»: нет явных переносов и текст короткий.
// Порог 42 символа — примерно ширина одной строки в пузыре при textSize ~16.
const SINGLE_LINE_MAX_CHARS = 42;

// Единая шкала отступов — весь вертикальный ритм кратен этим значениям.
const SPACING = { xs: 2, sm: 4, md: 6, lg: 8, xl: 12 } as const;

export const MarkdownMessage = ({
  text,
  isMyMessage,
  myMessageColor,
  otherMessageColor,
  textSize,
  time,
  status,
}: {
  text: string;
  isMyMessage: boolean;
  myMessageColor: string;
  otherMessageColor: string;
  textSize: number;
  time?: string;
  status?: 'sent' | 'read';
}) => {
  const textColor = isMyMessage ? myMessageColor : otherMessageColor;

  // Адаптивный line-height, округлённый до чётного — мелкий текст не «дрожит».
  const baseLineHeight = Math.round((textSize * 1.45) / 2) * 2;

  // Мягкие «плашки»: двухслойный фон (подложка + обводка одной тональности)
  // даёт матовую глубину без градиентов.
  const subtleBg = isMyMessage
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(0,0,0,0.045)';
  const subtleBgStrong = isMyMessage
    ? 'rgba(255,255,255,0.13)'
    : 'rgba(0,0,0,0.07)';
  const subtleBorder = isMyMessage
    ? 'rgba(255,255,255,0.16)'
    : 'rgba(0,0,0,0.09)';

  // Акцентный цвет подстраивается под фон пузыря: на тёмном светлее,
  // на светлом темнее — ссылка читается в обоих случаях.
  const accentColor = isMyMessage ? '#5fd4cc' : '#2fa8a0';

  // «Телеграмный» цвет времени: приглушённый, чтобы не спорить с текстом.
  const timeColor = isMyMessage
    ? 'rgba(255,255,255,0.62)'
    : 'rgba(0,0,0,0.42)';
  const statusColor = isMyMessage
    ? 'rgba(255,255,255,0.72)'
    : 'rgba(0,0,0,0.52)';

  // Однострочное сообщение? Тогда время ставим inline справа от текста,
  // а не отдельной полосой снизу.
  const isSingleLine =
    !!time && !text.includes('\n') && text.trim().length <= SINGLE_LINE_MAX_CHARS;

  if (!text || text.trim() === '') {
    return (
      <View
        style={[
          styles.container,
          time && !isSingleLine ? styles.containerWithTime : null,
        ]}
      >
        <View style={styles.inlineRow}>
          <Text
            style={[
              styles.messageText,
              styles.inlineText,
              {
                color: textColor,
                fontSize: textSize,
                lineHeight: baseLineHeight,
              },
            ]}
          />
          {time ? (
            <View style={styles.inlineTime} pointerEvents="none">
              <Text style={[styles.timeText, { color: timeColor }]}>{time}</Text>
              {isMyMessage && (
                <Text style={[styles.statusText, { color: statusColor }]}>
                  {status === 'read' ? '✓✓' : '✓'}
                </Text>
              )}
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  const urls = extractUrls(text);
  const hasUrls = urls.length > 0;

  // Базовые стили для Markdown.
  // ВАЖНО: react-native-enriched-markdown использует СВОЮ схему ключей
  // (paragraph, h1-h6, code, strikethrough, ...), а НЕ схему react-native-markdown-display.
  // Неизвестные ключи библиотека молча игнорирует и подставляет дефолтные цвета.
  const markdownStyles: MarkdownStyle = {
    paragraph: {
      fontFamily: 'MyCustomFont',
      color: textColor,
      fontSize: textSize,
      lineHeight: baseLineHeight,
      marginTop: 0,
      marginBottom: SPACING.sm,
    },
    h1: {
      fontFamily: 'MyCustomFont',
      fontSize: textSize + 11,
      fontWeight: '700',
      color: textColor,
      lineHeight: Math.round((textSize + 11) * 1.15),
      marginTop: 0, // Было SPACING.xl — именно это давало пустоту сверху
      marginBottom: SPACING.xs,
    },
    h2: {
      fontFamily: 'MyCustomFont',
      fontSize: textSize + 7,
      fontWeight: '700',
      color: textColor,
      lineHeight: Math.round((textSize + 7) * 1.15),
      marginTop: 0, // Было SPACING.lg
      marginBottom: SPACING.xs,
    },
    h3: {
      fontFamily: 'MyCustomFont',
      fontSize: textSize + 5,
      fontWeight: '700',
      color: textColor,
      lineHeight: Math.round((textSize + 5) * 1.15),
      marginTop: 0, // Было SPACING.md
      marginBottom: SPACING.xs,
    },
    h4: {
      fontFamily: 'MyCustomFont',
      fontSize: textSize + 3,
      fontWeight: '700',
      color: textColor,
      lineHeight: Math.round((textSize + 3) * 1.15),
      marginTop: 0,
      marginBottom: SPACING.xs,
    },
    h5: {
      fontFamily: 'MyCustomFont',
      fontSize: textSize + 1,
      fontWeight: '700',
      color: textColor,
      lineHeight: Math.round((textSize + 1) * 1.2),
      marginTop: 0,
      marginBottom: SPACING.xs,
    },
    h6: {
      fontFamily: 'MyCustomFont',
      fontSize: textSize,
      fontWeight: '700',
      color: textColor,
      lineHeight: baseLineHeight,
      marginTop: 0,
      marginBottom: SPACING.xs,
    },
    strong: {
      fontFamily: 'MyCustomFont',
      color: textColor,
    },
    em: {
      fontFamily: 'MyCustomFont',
      color: textColor,
      fontStyle: 'italic',
    },
    strikethrough: {
      color: textColor,
    },
    underline: {
      color: textColor,
    },
    // CodeStyle не поддерживает borderWidth/borderRadius/padding* —
    // «капсулу» имитируем только мягким, чуть более плотным фоном.
    code: {
      fontFamily: 'monospace',
      fontSize: Math.max(textSize - 2, 11),
      color: textColor,
      backgroundColor: subtleBgStrong,
    },
    list: {
      fontFamily: 'MyCustomFont',
      color: textColor,
      fontSize: textSize,
      lineHeight: baseLineHeight,
      bulletColor: textColor,
      markerColor: textColor,
      markerFontWeight: 'bold',
      marginTop: SPACING.xs,
      marginBottom: SPACING.xs,
    },
    link: {
      fontFamily: 'MyCustomFont',
      color: accentColor,
      underline: true,
    },
    blockquote: {
      color: textColor,
      fontFamily: 'MyCustomFont',
      fontSize: textSize,
      lineHeight: baseLineHeight,
      backgroundColor: subtleBg,
      borderColor: accentColor + '88', // ~53% прозрачности акцента
      borderWidth: 2,
      gapWidth: SPACING.xl,
      marginTop: SPACING.sm,
      marginBottom: SPACING.md,
    },
    codeBlock: {
      fontFamily: 'monospace',
      fontSize: Math.max(textSize - 2, 11),
      color: textColor,
      backgroundColor: subtleBgStrong,
      borderRadius: 10,
      padding: SPACING.xl,
      marginTop: SPACING.md,
      marginBottom: SPACING.md,
    },
    table: {
      color: textColor,
      headerTextColor: textColor,
      headerBackgroundColor: subtleBgStrong,
      rowEvenBackgroundColor: 'transparent',
      rowOddBackgroundColor: subtleBg,
      borderColor: subtleBorder,
      fontFamily: 'MyCustomFont',
      fontSize: textSize,
    },
    math: {
      color: textColor,
      backgroundColor: subtleBg,
    },
    inlineMath: {
      color: textColor,
    },
    taskList: {
      borderColor: subtleBorder,
      checkedTextColor: textColor,
      checkmarkColor: accentColor,
      checkboxSize: 15,
    },
    highlight: {
      color: textColor,
      backgroundColor: isMyMessage
        ? 'rgba(255,224,130,0.22)'
        : 'rgba(255,214,102,0.18)',
    },
    spoiler: {
      color: textColor,
    },
    thematicBreak: {
      color: subtleBorder,
    },
  };

  // Инлайн-время (в той же строке справа) — для однострочных сообщений
  const inlineTime = time ? (
    <View style={styles.inlineTime} pointerEvents="none">
      <Text style={[styles.timeText, { color: timeColor }]}>{time}</Text>
      {isMyMessage && (
        <Text style={[styles.statusText, { color: statusColor }]}>
          {status === 'read' ? '✓✓' : '✓'}
        </Text>
      )}
    </View>
  ) : null;

  // Абсолютный оверлей времени (правый нижний угол) — для многострочных
  const cornerTime = time ? (
    <View style={styles.timeOverlay} pointerEvents="none">
      <Text style={[styles.timeText, { color: timeColor }]}>{time}</Text>
      {isMyMessage && (
        <Text style={[styles.statusText, { color: statusColor }]}>
          {status === 'read' ? '✓✓' : '✓'}
        </Text>
      )}
    </View>
  ) : null;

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
              <View key={`text-wrap-${index}`} style={styles.block}>
                <EnrichedMarkdownText
                  flavor="github"
                  markdown={textBefore}
                  markdownStyle={markdownStyles}
                  onLinkPress={({ url }) => Linking.openURL(url)}
                />
              </View>
            );
          }
        }

        // Добавляем Open Graph превью
        parts.push(
          <View key={`og-wrap-${index}`} style={styles.block}>
            <OpenGraphPreview
              url={url}
              isMyMessage={isMyMessage}
              myMessageColor={myMessageColor}
              otherMessageColor={otherMessageColor}
              textSize={textSize}
            />
          </View>
        );

        // Обновляем оставшийся текст
        remainingText = remainingText.substring(urlIndex + url.length);
      }
    });

    // Добавляем оставшийся текст
    if (remainingText.trim()) {
      parts.push(
        <View key="text-end-wrap" style={styles.block}>
          <EnrichedMarkdownText
            flavor="github"
            markdown={remainingText}
            markdownStyle={markdownStyles}
            onLinkPress={({ url }) => Linking.openURL(url)}
          />
        </View>
      );
    }

    // С URL-превью сообщение почти всегда многострочное — время в угол
    return (
      <View style={[styles.container, time ? styles.containerWithTime : null]}>
        {parts}
        {cornerTime}
      </View>
    );
  }

  // Однострочное сообщение: время в той же строке справа от текста
  if (isSingleLine) {
    return (
      <View style={styles.container}>
        <View style={styles.inlineRow}>
          <View style={styles.inlineText}>
            <EnrichedMarkdownText
              flavor="github"
              markdown={text}
              markdownStyle={markdownStyles}
              onLinkPress={({ url }) => Linking.openURL(url)}
              onTaskListItemPress={({ index, checked, text }) => {
                console.log(`Task ${index}: ${checked ? 'checked' : 'unchecked'} - ${text}`);
              }}
            />
          </View>
          {inlineTime}
        </View>
      </View>
    );
  }

  // Многострочное сообщение: время абсолютом в правом нижнем углу
  return (
    <View style={[styles.container, time ? styles.containerWithTime : null]}>
      <EnrichedMarkdownText
        flavor="github"
        markdown={text}
        markdownStyle={markdownStyles}
        onLinkPress={({ url }) => Linking.openURL(url)}
        onTaskListItemPress={({ index, checked, text }) => {
          console.log(`Task ${index}: ${checked ? 'checked' : 'unchecked'} - ${text}`);
        }}
      />
      {cornerTime}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexShrink: 1,
  },
  // Резервируем место под время в правом нижнем углу,
  // чтобы длинная последняя строка не наезжала на него.
  containerWithTime: {
    paddingBottom: 18, // высота строки времени (14) + запас
  },
  block: {
    marginBottom: SPACING.md,
  },
  messageText: {
    fontFamily: 'MyCustomFont',
    flexWrap: 'wrap',
  },
  // Строка «текст + время» для однострочных сообщений
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACING.lg,
  },
  inlineText: {
    flexShrink: 1,
  },
  inlineTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingBottom: 1,
  },
  // Абсолютный оверлей для многострочных
  timeOverlay: {
    position: 'absolute',
    right: 4,
    bottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  timeText: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: 'MyCustomFont',
    letterSpacing: 0.1,
  },
  statusText: {
    fontSize: 10,
    lineHeight: 14,
    fontFamily: 'MyCustomFont',
  },
});
