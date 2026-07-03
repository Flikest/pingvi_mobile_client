import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SpoilerText } from './SpoilerText';

function highlightCode(code: string, index: number): React.ReactNode[] {
  const tokenRegex = /(\/\/.*$|const|let|var|function|return|if|else|else if|for|while|switch|case|break|continue|try|catch|finally|throw|new|this|class|export|import|from|default|async|await|true|false|null|undefined|'[^']*'|"[^"]*"|`[^`]*`|\b\d+?\b)/gm;
  const parts = code.split(tokenRegex);
  
  return parts.map((part, i) => {
    if (/^\/\/.*$/.test(part)) {
      return <Text key={`${index}-${i}`} style={styles.comment}>{part}</Text>;
    }
    if (/^(const|let|var|function|return|if|else|else if|for|while|switch|case|break|continue|try|catch|finally|throw|new|this|class|export|import|from|default|async|await|true|false|null|undefined)$/.test(part)) {
      return <Text key={`${index}-${i}`} style={styles.keyword}>{part}</Text>;
    }
    if (/^('[^']*'|"[^"]*"|`[^`]*`)$/.test(part)) {
      return <Text key={`${index}-${i}`} style={styles.string}>{part}</Text>;
    }
    if (/^\d+$/.test(part)) {
      return <Text key={`${index}-${i}`} style={styles.number}>{part}</Text>;
    }
    return part;
  });
}

export function encodingMarkdown(text: string, textColor?: string): React.ReactNode[] {
  const regex = /(```[\s\S]+?```|\|\|[^|]+\|\||\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|~~[^~]+~~)/g;
  const parts = text.split(regex);
  const result: React.ReactNode[] = [];

  parts.forEach((part, index) => {
    // ```код``` - блочный код
    if (part.startsWith('```') && part.endsWith('```')) {
      const content = part.slice(3, -3);
      const lines = content.split('\n');
      const language = lines[0].trim();
      const codeContent = lines.slice(1).join('\n');
      
      result.push(
        <React.Fragment key={`fragment-${index}`}>
          {index > 0 && '\n'}
          <View style={styles.codeBlockWrapper}>
            <View style={styles.codeHeader}>
              <View style={styles.codeDots}>
                <View style={[styles.dot, styles.dotRed]} />
                <View style={[styles.dot, styles.dotYellow]} />
                <View style={[styles.dot, styles.dotGreen]} />
              </View>
              {language && (
                <Text style={styles.codeLanguage}>{language}</Text>
              )}
            </View>
            <View style={styles.codeBlock}>
              <Text style={styles.codeText}>
                {highlightCode(codeContent, index)}
              </Text>
            </View>
          </View>
          {'\n'}
        </React.Fragment>
      );
      return;
    }

    // ||скрытый текст||
    if (part.startsWith('||') && part.endsWith('||')) {
      const content = part.slice(2, -2);
      result.push(<SpoilerText key={index}>{content}</SpoilerText>);
      return;
    }
    
    // **жирный текст**
    if (part.startsWith('**') && part.endsWith('**')) {
      const content = part.slice(2, -2);
      result.push(
        <Text key={index} style={[styles.boldText, { color: textColor || styles.boldText.color }]}>
          {content}
        </Text>
      );
      return;
    }
    
    // __курсивный текст__
    if (part.startsWith('__') && part.endsWith('__')) {
      const content = part.slice(2, -2);
      result.push(
        <Text key={index} style={[styles.italicText, { color: textColor || styles.italicText.color }]}>
          {content}
        </Text>
      );
      return;
    }
    
    // `Обычный строчный код`
    if (part.startsWith('`') && part.endsWith('`')) {
      const content = part.slice(1, -1);
      result.push(<Text key={index} style={styles.inlineCode}>{content}</Text>);
      return;
    }
    
    // ~~зачеркнутый текст~~
    if (part.startsWith('~~') && part.endsWith('~~')) {
      const content = part.slice(2, -2);
      result.push(
        <Text key={index} style={[styles.strikethroughText, { color: textColor || styles.strikethroughText.color }]}>
          {content}
        </Text>
      );
      return;
    }

    // Обычный текст
    if (part.trim()) {
      result.push(
        <Text key={index} style={[styles.normalText, { color: textColor || styles.normalText.color }]}>
          {part}
        </Text>
      );
    }
  });

  return result;
}


const styles = StyleSheet.create({
  normalText: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'MyCustomFont',
  },
  
  boldText: { 
    fontWeight: '700',
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'MyCustomFont',
  },
  
  italicText: { 
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'MyCustomFont',
  },
  
  inlineCode: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    backgroundColor: 'rgba(78, 205, 196, 0.08)',
    color: '#4ecdc4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.15)',
  },
  
  strikethroughText: { 
    textDecorationLine: 'line-through',
    opacity: 0.6,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'MyCustomFont',
  },
  
  // БЛОЧНЫЙ КОД - гарантированно блочный элемент
  codeBlockWrapper: {
    marginVertical: 13,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    // КЛЮЧЕВЫЕ СТИЛИ ДЛЯ БЛОЧНОСТИ:
    width: '100%',          // Занимает всю ширину
    alignSelf: 'stretch',   // Растягивается
    flexShrink: 0,          // Не сжимается
    flexGrow: 0,           // Не растягивается (фиксированный блок)
  },
  
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  
  codeDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginRight: 12,
  },
  
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  
  dotRed: {
    backgroundColor: '#ff5f56',
  },
  
  dotYellow: {
    backgroundColor: '#ffbd2e',
  },
  
  dotGreen: {
    backgroundColor: '#27c93f',
  },
  
  codeLanguage: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  
  codeBlock: {
    padding: 0,
    width: '100%',
  },
  
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 14,
    lineHeight: 22,
    color: '#e6edf3',
    // Текст внутри может переноситься, но сам блок остается блочным
    flexWrap: 'wrap',
  },
  
  keyword: {
    color: '#ff7b72',
    fontWeight: '600',
  },
  string: {
    color: '#a5d6ff',
  },
  number: {
    color: '#79c0ff',
  },
  comment: {
    color: '#8b949e',
    fontStyle: 'italic',
  },
});

export function decodingMarkdown() {
  // Декодирование markdown
}
