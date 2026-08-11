import { Audio } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Image,
    Keyboard,
    LayoutAnimation,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { ImageLibraryOptions, launchImageLibrary } from 'react-native-image-picker';
import { CurrentMessageTypeImage } from './types';

export type Block = {
    message: string;
    type: string;
};

export type ReplyMessage = {
    id: string;
    sender_id: string;
    message: string;
    is_my: boolean;
    sender_name?: string;
};

interface InputFormationProps {
    onSend: (blocks: Block[]) => void;
    replyMessage?: ReplyMessage | null;
    replyRoleColor?: string | null;
    onCancelReply: () => void;
}

export const InputFormation = React.memo(({ 
    onSend,
    replyMessage,
    replyRoleColor,
    onCancelReply,
}: InputFormationProps) => {
    const [currentMessageType, setCurrentMessageType] = useState<string>(CurrentMessageTypeImage.Voice);
    
    const [value, setValue] = useState<Block[]>([{ message: '', type: 'text' }]);
    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [isOverflowing, setIsOverflowing] = useState<boolean>(false);
    const [imageUrl, setImageUrl] = useState<string[]>();
    
    // Состояния для записи
    const [isRecording, setIsRecording] = useState<boolean>(false);
    const [recordingType, setRecordingType] = useState<'voice' | 'video' | null>(null);
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isCancelled, setIsCancelled] = useState<boolean>(false);

    const inputsRef = useRef<{ [key: number]: TextInput | null }>({});
    const selectionsRef = useRef<{ [key: number]: number }>({});
    const animatedValue = useRef(new Animated.Value(0)).current;
    const translateX = useRef(new Animated.Value(0)).current;
    const scale = useRef(new Animated.Value(1)).current;

    const selectImage = async () => {
        const options: ImageLibraryOptions = { mediaType: 'mixed', quality: 1, selectionLimit: 1, includeBase64: false };
        const response = await launchImageLibrary(options);
        if (response.assets && response.assets.length > 0) {
            const urls: string[] = [];
            response.assets.forEach((asset) => urls.push(asset.uri as string));
            setImageUrl(urls);
            // Отправляем изображение сразу
            onSend(urls.map(uri => ({ message: uri, type: 'image' })));
        }
    };

    useEffect(() => {
        Animated.timing(animatedValue, { toValue: replyMessage ? 1 : 0, duration: 200, useNativeDriver: true }).start();
    }, [replyMessage, animatedValue]);

    const checkOverflow = useCallback((contentWidth: number, contentHeight: number) => {
        const overflow = contentHeight > 110;
        if (overflow !== isOverflowing) {
            setIsOverflowing(overflow);
        }
        if (!overflow && isExpanded) {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setIsExpanded(false);
        }
    }, [isExpanded, isOverflowing]);

    const handleTextChange = (index: number, textValue: string) => {
        setValue(prev => prev.map((block, i) => i === index ? { ...block, message: textValue } : block));
    };

    const handleEnter = (index: number, currentText: string, selectionStart: number) => {
        const textBeforeCursor = currentText.substring(0, selectionStart);
        const textAfterCursor = currentText.substring(selectionStart);

        const updatedBlocks = [...value];
        updatedBlocks[index] = { ...updatedBlocks[index], message: textBeforeCursor };
        updatedBlocks.splice(index + 1, 0, { message: textAfterCursor, type: 'text' });
        
        setValue(updatedBlocks);

        setTimeout(() => {
            inputsRef.current[index + 1]?.focus();
        }, 40);
    };

    const handleKeyPress = (index: number, e: any, currentText: string) => {
        if (e.nativeEvent.key === 'Backspace' && currentText.length === 0 && index > 0) {
            const updatedBlocks = [...value];
            updatedBlocks.splice(index, 1);
            setValue(updatedBlocks);

            setTimeout(() => {
                inputsRef.current[index - 1]?.focus();
            }, 40);
        }
    };

    const handleSend = () => {
        const hasText = value.some(block => block.message.trim().length > 0);
        if (hasText) {
            onSend(value);
            setValue([{ message: '', type: 'text' }]);
            Keyboard.dismiss();
            if (isExpanded) setIsExpanded(false);
            onCancelReply();
        }
    };

    // === ФУНКЦИИ ЗАПИСИ ГОЛОСА ===
    const startVoiceRecording = async () => {
        try {
            const permission = await Audio.requestPermissionsAsync();
            if (!permission.granted) {
                Alert.alert('Разрешение не получено', 'Необходимо разрешение для записи аудио');
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            
            setRecording(recording);
            setIsRecording(true);
            setRecordingType('voice');
            setIsCancelled(false);
            
            // Анимация увеличения кнопки
            Animated.spring(scale, {
                toValue: 1.3,
                useNativeDriver: true,
            }).start();

            console.log('Запись голоса начата');
        } catch (err) {
            console.error('Не удалось начать запись:', err);
            Alert.alert('Ошибка', 'Не удалось начать запись');
        }
    };

    const stopVoiceRecording = async (cancel: boolean = false) => {
        if (!recording) return;

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);
            setIsRecording(false);
            setRecordingType(null);

            // Сброс анимации
            Animated.spring(scale, {
                toValue: 1,
                useNativeDriver: true,
            }).start();
            Animated.spring(translateX, {
                toValue: 0,
                useNativeDriver: true,
            }).start();

            if (!cancel && uri) {
                // Отправляем голосовое сообщение
                onSend([{ message: uri, type: 'voice' }]);
                Keyboard.dismiss();
                if (isExpanded) setIsExpanded(false);
                onCancelReply();
                console.log('Голосовое отправлено:', uri);
            } else {
                console.log('Запись отменена');
            }
        } catch (err) {
            console.error('Ошибка при остановке записи:', err);
        }
    };

    const cancelVoiceRecording = () => {
        setIsCancelled(true);
        stopVoiceRecording(true);
    };

    // === ФУНКЦИИ ЗАПИСИ ВИДЕО ===
    const startVideoRecording = async () => {
        try {
            const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
            if (!cameraPermission.granted) {
                Alert.alert('Разрешение не получено', 'Необходимо разрешение для камеры');
                return;
            }

            // Для видео используем ImagePicker вместо CameraView для простоты
            const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Videos,
                allowsEditing: false,
                quality: 1,
                videoQuality: ImagePicker.UIImagePickerControllerQualityType.High,
                videoMaxDuration: 60,
            });

            if (!result.canceled && result.assets[0]?.uri) {
                const uri = result.assets[0].uri;
                onSend([{ message: uri, type: 'video' }]);
                Keyboard.dismiss();
                if (isExpanded) setIsExpanded(false);
                onCancelReply();
                console.log('Видео отправлено:', uri);
            }
        } catch (err) {
            console.error('Ошибка при записи видео:', err);
            Alert.alert('Ошибка', 'Не удалось записать видео');
        }
    };

    // === ЖЕСТ ДЛЯ ОТМЕНЫ ЗАПИСИ ===
    const panGesture = Gesture.Pan()
        .enabled(isRecording && recordingType === 'voice')
        .hitSlop({ top: 40, bottom: 40, left: 10, right: 10 })
        .onUpdate((event) => {
            if (event.translationX < 0) {
                translateX.setValue(event.translationX);
                setIsCancelled(event.translationX < -100);
            }
        })
        .onEnd((event) => {
            if (event.translationX < -100) {
                cancelVoiceRecording();
            } else {
                if (isRecording && recordingType === 'voice') {
                    stopVoiceRecording(false);
                }
            }
        });

    // Функция для получения превью текста из reply сообщения
    const getReplyPreviewText = (reply: ReplyMessage): string => {
        try {
            const blocks: any[] = JSON.parse(reply.message);
            const textBlock = blocks.find((block: any) => block.type === 'text');
            return textBlock?.message || 'Сообщение';
        } catch {
            return reply.message || 'Сообщение';
        }
    };

    // Функция для определения типа медиа в reply
    const getReplyMediaType = (reply: ReplyMessage): string | null => {
        try {
            const blocks: any[] = JSON.parse(reply.message);
            const mediaBlock = blocks.find((block: any) => 
                block.type === 'image' || 
                block.type === 'video' || 
                block.type === 'voice' ||
                block.type === 'audio' ||
                block.type === 'sticker'
            );
            if (mediaBlock) {
                switch (mediaBlock.type) {
                    case 'image': return '📷 Фото';
                    case 'video': return '📹 Видео';
                    case 'voice': return '🎤 Голосовое';
                    case 'audio': return '🎵 Аудио';
                    case 'sticker': return '😊 Стикер';
                    default: return 'Медиа';
                }
            }
            return null;
        } catch {
            return null;
        }
    };

    const showSendBlock = value.some(block => block.message.trim().length > 0);
    
    return (
        <View style={styles.inputContainer}>
            
            {/* ПАНЕЛЬ ОТВЕТА НА СООБЩЕНИЕ */}
            {replyMessage && (
                <Animated.View style={[
                    styles.replyContainer,
                    {
                        opacity: animatedValue,
                        transform: [{
                            translateY: animatedValue.interpolate({
                                inputRange: [0, 1],
                                outputRange: [15, 0]
                            })
                        }]
                    }
                ]}>
                    <View style={[styles.replyBorder, { backgroundColor: replyRoleColor || '#4ecdc4' }]} />

                    <View style={styles.replyContent}>
                        <Text style={[
                            styles.replyName,
                            replyRoleColor ? { color: replyRoleColor } : null
                        ]} numberOfLines={1}>
                            {replyMessage.is_my ? 'You' : (replyMessage.sender_name || 'Пользователь')}
                        </Text>
                        <Text style={styles.replyText} numberOfLines={2}>
                            {getReplyMediaType(replyMessage) || getReplyPreviewText(replyMessage)}
                        </Text>
                    </View>
                    
                    <TouchableOpacity onPress={onCancelReply} style={styles.closeReplyButton} activeOpacity={0.7}>
                        <Image 
                            source={{ uri: "https://cdn-icons-png.flaticon.com/512/1828/1828665.png" }} 
                            style={styles.closeIcon} 
                        />
                    </TouchableOpacity>
                </Animated.View>
            )}

            {isOverflowing && (
                <GestureDetector gesture={Gesture.Pan()
                    .hitSlop({ top: 40, bottom: 40, left: 10, right: 10 })
                    .activeOffsetY([-10, 10])
                    .runOnJS(true)
                    .onEnd((event) => {
                        if (!isOverflowing) return;
                        if (event.translationY < -20 && !isExpanded) {
                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                            setIsExpanded(true);
                        } 
                        else if (event.translationY > 20 && isExpanded) {
                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                            setIsExpanded(false);
                        }
                    })}>
                    <View style={styles.dragHandleContainer}>
                        <View style={[
                            styles.dragHandle,
                            isExpanded && styles.dragHandleActive
                        ]} />
                    </View>
                </GestureDetector>
            )}
            
            <View style={[
                styles.textInputWrapper,
                isExpanded && styles.textInputWrapperExpanded
            ]}>
                <ScrollView 
                    scrollEnabled={isExpanded}
                    showsVerticalScrollIndicator={isExpanded}
                    keyboardShouldPersistTaps="handled"
                    onContentSizeChange={checkOverflow}
                >
                    {value.map((block, index) => (
                        <TextInput
                            key={index}
                            ref={el => { inputsRef.current[index] = el; }}
                            placeholder={index === 0 ? (replyMessage ? `answer   ${replyMessage.sender_name || 'пользователю'}...` : "Сообщение") : ""}
                            onChangeText={(textValue) => handleTextChange(index, textValue)}
                            onKeyPress={(e) => handleKeyPress(index, e, block.message)}
                            onSubmitEditing={() => {
                                const cursorPosition = selectionsRef.current[index] || 0;
                                handleEnter(index, block.message, cursorPosition);
                            }}
                            onSelectionChange={(e) => {
                                selectionsRef.current[index] = e.nativeEvent.selection.start;
                            }}
                            value={block.message}
                            style={[
                                styles.inputBody,
                                isFocused && styles.inputFocused,
                                isExpanded && styles.inputBodyExpanded,
                                { minHeight: 30, paddingVertical: 2 }
                            ]}
                            placeholderTextColor="#6b7280"
                            multiline={true} 
                            blurOnSubmit={false}
                            returnKeyType="next"
                            onFocus={() => setIsFocused(true)}
                            onBlur={() => setIsFocused(false)}
                        />
                    ))}
                </ScrollView>
            </View>
            
            <View style={styles.buttonRow}>
                <View style={styles.leftButtons}>
                    <TouchableOpacity style={styles.iconButton} onPress={selectImage} activeOpacity={0.7}>
                        <Image source={{ uri: CurrentMessageTypeImage.File }} style={styles.sendImage} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconButton} onPress={startVideoRecording} activeOpacity={0.7}>
                        <Image source={{ uri: CurrentMessageTypeImage.Sticker }} style={styles.sendImage} />
                    </TouchableOpacity>
                </View>

                <View style={styles.rightButtons}>
                    {showSendBlock ? (
                        <>
                            {isRecording && recordingType === 'voice' ? (
                                <GestureDetector gesture={panGesture}>
                                    <Animated.View style={[
                                        styles.recordingButton,
                                        {
                                            transform: [
                                                { translateX },
                                                { scale }
                                            ],
                                            backgroundColor: isCancelled ? '#FF3B30' : '#007AFF'
                                        }
                                    ]}>
                                        <Text style={styles.recordingText}>
                                            {isCancelled ? 'Отменить' : '🎤 Запись...'}
                                        </Text>
                                    </Animated.View>
                                </GestureDetector>
                            ) : (
                                <TouchableOpacity 
                                    onPress={startVoiceRecording} 
                                    style={styles.iconButton} 
                                    activeOpacity={0.7}
                                >
                                    <Image source={{ uri: CurrentMessageTypeImage.Voice }} style={styles.sendImage} />
                                </TouchableOpacity>
                            )}
                            
                            <TouchableOpacity onPress={handleSend} style={styles.sendButtonActive} activeOpacity={0.7}>
                                <Image source={{ uri: CurrentMessageTypeImage.Message }} style={styles.sendImageActive} />
                            </TouchableOpacity>
                        </>
                    ) : (
                        <TouchableOpacity 
                            onPress={() => setCurrentMessageType(
                                currentMessageType === CurrentMessageTypeImage.Video
                                    ? CurrentMessageTypeImage.Voice
                                    : CurrentMessageTypeImage.Video
                            )}
                            style={styles.iconButton}
                            activeOpacity={0.7}
                        >
                            <Image source={{ uri: currentMessageType }} style={styles.sendImage} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Индикатор записи */}
            {isRecording && recordingType === 'voice' && (
                <Animated.View style={styles.recordingIndicator}>
                    <View style={styles.recordingDot} />
                    <Text style={styles.recordingStatus}>
                        {isCancelled ? 'Отмена...' : 'Запись... Свайпните влево для отмены'}
                    </Text>
                </Animated.View>
            )}
        </View>
    );
});

InputFormation.displayName = 'InputFormation';

const styles = StyleSheet.create({
    inputContainer: {
        marginBottom: 20,
        alignSelf: "center",
        backgroundColor: '#181b22',
        borderRadius: 23,
        width: "95%",
        paddingTop: 8,
        paddingHorizontal: 12,
    },
    dragHandleContainer: {
        alignItems: 'center',
        paddingVertical: 4,
        marginBottom: 2,
    },
    dragHandle: {
        width: 90,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    dragHandleActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.5)',
    },
    textInputWrapper: {
        backgroundColor: "#1a233200",
        minHeight: 40,
        maxHeight: 120,
        justifyContent: "flex-end",
    },
    textInputWrapperExpanded: {
        maxHeight: 290, 
        minHeight: 120,
    },
    inputBody: {
        color: "#ffffff",
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        minHeight: 38,
        maxHeight: 118,
        lineHeight: 20,
        paddingTop: 10,
        paddingBottom: 10,
        textAlignVertical: 'top',
        backgroundColor: 'transparent',
    },
    inputBodyExpanded: {
        maxHeight: 290,
        minHeight: 118,
    },
    inputFocused: {
        // стили при фокусе
    },
    buttonRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        minHeight: 48,
    },
    leftButtons: {
        flexDirection: "row",
        gap: 8,
        alignItems: "center",
    },
    rightButtons: {
        flexDirection: "row",
        gap: 8,
        alignItems: "center",
    },
    iconButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
    },
    sendButtonActive: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        backgroundColor: '#4ecdc4',
    },
    replyContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 4,
        marginBottom: 8,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    replyBorder: {
        width: 3,
        height: '85%',
        backgroundColor: '#4ecdc4',
        borderRadius: 2,
    },
    replyContent: {
        flex: 1,
        paddingLeft: 12,
        justifyContent: 'center',
    },
    replyName: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
        color: '#4ecdc4',
        marginBottom: 2,
    },
    replyText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.6)',
    },
    closeReplyButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 16,
    },
    closeIcon: {
        width: 16,
        height: 16,
        tintColor: 'rgba(255, 255, 255, 0.4)',
    },
    sendImage: {
        width: 24,
        height: 24,
        tintColor: '#4ecdc4',
    },
    sendImageActive: {
        width: 24,
        height: 24,
        tintColor: '#0a0c10',
    },
    recordingButton: {
        width: 120,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#007AFF',
    },
    recordingText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    recordingIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: 'rgba(0, 122, 255, 0.1)',
        borderRadius: 12,
        marginTop: 8,
    },
    recordingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF3B30',
        marginRight: 8,
    },
    recordingStatus: {
        color: '#FFFFFF',
        fontSize: 12,
        opacity: 0.7,
    },
});
