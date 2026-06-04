import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

interface SpoilerTextProps {
  children: string;
}

export const SpoilerText: React.FC<SpoilerTextProps> = ({ children }) => {
  const [isRevealed, setIsRevealed] = useState(false);

  // Скрываем символы, если спойлер не кликнут
  const hiddenText = children.replace(/[^\s]/g, '░');

  return (
    <Text 
      onPress={() => setIsRevealed(true)} 
      style={[styles.spoilerText, !isRevealed && styles.hiddenText]}
    >
      {isRevealed ? children : hiddenText}
    </Text>
  );
};

const styles = StyleSheet.create({
  spoilerText: {
    color: '#000',
  },
  hiddenText: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 3,
  },
})
