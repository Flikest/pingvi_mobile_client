import React from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { SpoilerText } from './SpoilerText';

function highlightCode(code: string, index: number): React.ReactNode[] {
  const tokenRegex = /(const|let|var|function|return|if|else|true|false|'[^']*'|"[^"]*"|`[^`]*`|\b\d+?\b)/g;
  const parts = code.split(tokenRegex);

  return parts.map((part, i) => {
    // Подсветка синтаксиса
    if (/^(const|let|var|function|return|if|else|true|false)\$/.test(part)) {
      return <Text key={`${index}-${i}`} style={styles.keyword}>{part}</Text>;
    }
    // строки
    if (/^('[^']*'|"[^"]*"|`[^`]*`)$/.test(part)) {
      return <Text key={`\({index}-\){i}`} style={styles.string}>{part}</Text>;
    }
    // чисела
    if (/^\d+$/.test(part)) {
      return <Text key={`\({index}-\){i}`} style={styles.number}>{part}</Text>;
    }
    
    return part;
  });
}

export function encodingMarkdown(text: string): React.ReactNode[] {
  const regex = /(```[\s\S]+?```|\|\|[^|]+\|\||\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|~~[^~]+~~)/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    // ```код```
    if (part.startsWith('```') && part.endsWith('```')) {
      const content = part.slice(3, -3);
      
      return (
        <Text key={index} style={styles.inlineCodeContainer}>
          {highlightCode(content, index)}
        </Text>
      );
    }

    // ||скрытый текст||
    if (part.startsWith('||') && part.endsWith('||')) {
      const content = part.slice(2, -2);
      return <SpoilerText key={index}>{content}</SpoilerText>;
    }
    
    // **жирный текст**
    if (part.startsWith('**') && part.endsWith('**')) {
      const content = part.slice(2, -2);
      return <Text key={index} style={styles.boldText}>{content}</Text>;
    }
    
    // __курсивный текст__
    if (part.startsWith('__') && part.endsWith('__')) {
      const content = part.slice(2, -2);
      return <Text key={index} style={styles.italicText}>{content}</Text>;
    }
    
    // `Обычный строчный код`
    if (part.startsWith('`') && part.endsWith('`')) {
      const content = part.slice(1, -1);
      return <Text key={index} style={styles.monoshrincText}>{content}</Text>;
    }
    
    // ~~зачеркнутый текст~~
    if (part.startsWith('~~') && part.endsWith('~~')) {
      const content = part.slice(2, -2);
      return <Text key={index} style={styles.strikethroughText}>{content}</Text>;
    }

    // Обычный текст
    return part;
  });
}



export function decodingMarkdown() {

}

const styles = StyleSheet.create({
  boldText: { fontWeight: 'bold' },
  italicText: { fontStyle: 'italic' },
  monoshrincText: { 
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', 
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 4,
    borderRadius: 3,
  },
  strikethroughText: { textDecorationLine: 'line-through' },
  
  inlineCodeContainer: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    backgroundColor: '#f4f4f4',
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6, 
    color: '#333',
  },

  keyword: {
    color: '#d73a49',
    fontWeight: 'bold',
  },
  string: {
    color: '#032f62',
  },
  number: {
    color: '#005cc5',
  },
});


