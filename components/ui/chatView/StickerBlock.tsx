import LottieView from 'lottie-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface StickerBlockProps {
    block: {
        uri: string;
        width?: number;
        height?: number;
    };
    isMyMessage: boolean;
    onPress?: () => void;
}

export const StickerBlock: React.FC<StickerBlockProps> = ({ 
    block, 
    isMyMessage, 
    onPress 
}) => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const animationRef = useRef<LottieView>(null);

    useEffect(() => {
        // Проверяем, что URI существует
        if (!block.uri) {
            setLoading(false);
            setError(true);
            return;
        }

        // Небольшая задержка для авто-воспроизведения
        const timer = setTimeout(() => {
            try {
                animationRef.current?.play();
            } catch (e) {
                console.log('Error playing sticker:', e);
            }
        }, 200);

        return () => clearTimeout(timer);
    }, []);

    const handleLoad = () => {
        setLoading(false);
    };

    const handleError = () => {
        setLoading(false);
        setError(true);
        console.log('Failed to load sticker:', block.uri);
    };

    if (error) {
        return (
            <TouchableOpacity 
                onPress={onPress}
                activeOpacity={0.7}
                style={[styles.container, styles.errorContainer]}
            >
                <Text style={styles.errorText}>😅</Text>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity 
            onPress={onPress}
            activeOpacity={0.7}
            style={styles.container}
        >
            {loading && (
                <View style={[styles.stickerContainer, styles.loadingContainer]}>
                    <ActivityIndicator color={isMyMessage ? '#0a0c10' : '#4ecdc4'} />
                </View>
            )}
            
            <LottieView
                ref={animationRef}
                source={{ uri: block.uri }}
                style={[
                    styles.stickerContainer,
                    { 
                        width: block.width || 150,
                        height: block.height || 150,
                        opacity: loading ? 0 : 1
                    }
                ]}
                loop={true}
                autoPlay={true}
                speed={1}
                onLoad={handleLoad}
                onError={handleError}
                resizeMode="contain"
                hardwareAccelerationAndroid
            />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 2,
    },
    stickerContainer: {
        width: 150,
        height: 150,
        borderRadius: 12,
    },
    loadingContainer: {
        backgroundColor: 'rgba(0,0,0,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
        zIndex: 1,
    },
    errorContainer: {
        width: 100,
        height: 100,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
    },
    errorText: {
        fontSize: 32,
    },
});
