import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastNotificationProps {
  visible: boolean;
  message: string;
  type?: ToastType;
  duration?: number;
  onClose?: () => void;
}

const TYPE_CONFIG: Record<ToastType, { icon: string; color: string; bgColor: string }> = {
  success: { icon: 'check-circle', color: '#4ecdc4', bgColor: 'rgba(78, 205, 196, 0.15)' },
  error:   { icon: 'alert-circle', color: '#ff6b6b', bgColor: 'rgba(255, 107, 107, 0.15)' },
  warning: { icon: 'alert-triangle', color: '#feca57', bgColor: 'rgba(254, 202, 87, 0.15)' },
  info:    { icon: 'info', color: '#74b9ff', bgColor: 'rgba(116, 185, 255, 0.15)' },
};

export function ToastNotification({
  visible,
  message,
  type = 'info',
  duration = 3000,
  onClose,
}: ToastNotificationProps) {
  const [isVisible, setIsVisible] = useState(visible);
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setIsVisible(visible);
  }, [visible]);

  useEffect(() => {
    if (!isVisible) return;

    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 12,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setIsVisible(false);
        onClose?.();
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [isVisible, duration, onClose]);

  if (!isVisible) return null;

  const config = TYPE_CONFIG[type];

  const slidePosition = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 0],
  });

  const opacity = fadeAnim;

  return (
    <Animated.View
      style={[
        styles.container,
        { opacity, transform: [{ translateY: slidePosition }] },
      ]}
    >
      <View style={[styles.content, { backgroundColor: config.bgColor, borderColor: config.color }]}>
        <Feather name={config.icon} size={18} color={config.color} style={styles.icon} />
        <Text style={[styles.message, { color: '#ffffff' }]}>{message}</Text>
        <Pressable style={styles.closeButton} onPress={() => {
          Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
          Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
            setIsVisible(false);
            onClose?.();
          });
        }}>
          <Feather name="x" size={14} color={config.color} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
    paddingHorizontal: 20,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 400,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 52,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  message: {
    flex: 1,
    fontFamily: 'MyCustomFont',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
  },
});
