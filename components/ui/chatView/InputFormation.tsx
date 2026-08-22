// InputFormation.tsx

import { FontAwesome, FontAwesome5, Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Keyboard,
    LayoutAnimation,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ImageLibraryOptions, launchImageLibrary } from 'react-native-image-picker';
import EmojiPicker from '../modals/EmojiPicker';
import VoiceMessagePlayer from './PlaySound';
import { CurrentMessageTypeImage } from './types';
import VideoRingPlayer from './VideoRingPlayer';
import VideoRingRecorder from './VideoRingRecorder';

export type Block = {
    message: string;
    type: string;
    uri?: string;
};

export type ReplyMessage = {
    id: string;
    sender_id: string;
    message: string;
    is_my: boolean;
    sender_name?: string;
};

export type EditMessageData = {
    id: string;
    blocks: Block[];
} | null;

interface InputFormationProps {
    onSend: (blocks: Block[]) => void;
    onEditMessage?: (messageId: string, blocks: Block[]) => void;
    replyMessage?: ReplyMessage | null;
    replyRoleColor?: string | null;
    permissionsToChat: string | null
    onCancelReply: () => void;
    onJoinChat?: () => void;
    editMessageData?: EditMessageData;
    onCancelEdit?: () => void;
}

export const InputFormation = React.memo(({ 
    onSend,
    onEditMessage,
    replyMessage,
    permissionsToChat,
    replyRoleColor,
    onCancelReply,
    onJoinChat,
    editMessageData,
    onCancelEdit,
}: InputFormationProps) => {
    const [currentMessageType, setCurrentMessageType] = useState<string>(CurrentMessageTypeImage.Voice);
    const [value, setValue] = useState<Block[]>([{ message: '', type: 'text' }]);
    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [isOverflowing, setIsOverflowing] = useState<boolean>(false);
    const [imageUrl, setImageUrl] = useState<string[]>();
    
    const [isVoiceRecording, setIsVoiceRecording] = useState<boolean>(false);
    const [voiceRecordingDuration, setVoiceRecordingDuration] = useState<number>(0);
    const [isVoiceLoading, setIsVoiceLoading] = useState<boolean>(false);
    
    const pulseAnim = useRef(new Animated.Value(1)).current;
    
    const voiceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const voiceRecordingRef = useRef<Audio.Recording | null>(null);

    const [showRingRecorder, setShowRingRecorder] = useState<boolean>(false);
    const [isHoldingVideoRecord, setIsHoldingVideoRecord] = useState<boolean>(false);

    const inputsRef = useRef<{ [key: number]: TextInput | null }>({});
    const selectionsRef = useRef<{ [key: number]: number }>({});
    const animatedValue = useRef(new Animated.Value(0)).current;

    const [showPicker, setShowPicker] = useState<boolean>(false)
    const [keyboardHeight, setKeyboardHeight] = useState<number>(0);

    // Загружаем данные для редактирования
    useEffect(() => {
        if (editMessageData) {
            const blocks = editMessageData.blocks;
            // Проверяем, есть ли текстовые блоки и добавляем пустой в конце если нужно
            let hasTextBlock = blocks.some(block => block.type === 'text');
            let blocksToSet = [...blocks];
            
            // Если последний блок не текстовый или нет текстовых блоков, добавляем пустой текстовый
            const lastBlock = blocksToSet[blocksToSet.length - 1];
            if (!hasTextBlock || (lastBlock && lastBlock.type !== 'text')) {
                blocksToSet.push({ message: '', type: 'text' });
            }
            
            setValue(blocksToSet);
            
            // Фокусируемся на последнем текстовом блоке
            setTimeout(() => {
                let lastTextIndex = -1;
                for (let i = 0; i < blocksToSet.length; i++) {
                    if (blocksToSet[i].type === 'text') {
                        lastTextIndex = i;
                    }
                }
                if (lastTextIndex >= 0) {
                    inputsRef.current[lastTextIndex]?.focus();
                }
            }, 100);
        }
    }, [editMessageData]);

    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            'keyboardDidShow',
            (e) => {
                setKeyboardHeight(e.endCoordinates.height);
                if (showPicker) {
                    setShowPicker(false);
                }
            }
        );
        const keyboardDidHideListener = Keyboard.addListener(
            'keyboardDidHide',
            () => {
                setKeyboardHeight(0);
            }
        );

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
        };
    }, [showPicker]);

    const startPulseAnimation = () => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.4,
                    duration: 400,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    };

    const stopPulseAnimation = () => {
        pulseAnim.stopAnimation();
        pulseAnim.setValue(1);
    };

    const startVoiceRecording = async () => {
        if (isVoiceRecording) return;
        
        try {
            setIsVoiceLoading(true);
            
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Microphone access is needed to record voice messages.');
                setIsVoiceLoading(false);
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );

            voiceRecordingRef.current = recording;
            setIsVoiceRecording(true);
            setVoiceRecordingDuration(0);
            setIsVoiceLoading(false);
            
            startPulseAnimation();

            voiceTimerRef.current = setInterval(() => {
                setVoiceRecordingDuration(prev => {
                    if (prev >= 60) {
                        stopVoiceRecording();
                        return 60;
                    }
                    return prev + 1;
                });
            }, 1000);

        } catch (error) {
            console.error('Error starting voice recording:', error);
            Alert.alert('Error', 'Failed to start voice recording.');
            setIsVoiceLoading(false);
            stopPulseAnimation();
            setIsVoiceRecording(false);
        }
    };

    const trimMessage = () => {
        let updatedValue = value;

        if (updatedValue.length > 0 && updatedValue[0].type === "text" && updatedValue[0].message === "") {
            updatedValue.shift();
        }

        if (updatedValue.length > 0 && updatedValue[updatedValue.length - 1].type === "text" && updatedValue[updatedValue.length - 1].message === "") {
            updatedValue.pop();
        }

        setValue(updatedValue);
    };

    const addVoiceBlockToInput = (uri: string) => {
        let lastTextIndex = -1;
        for (let i = 0; i < value.length; i++) {
            if (value[i].type === 'text') {
                lastTextIndex = i;
            }
        }        

        const insertIndex = lastTextIndex >= 0 ? lastTextIndex + 1 : value.length;
        
        const voiceBlock: Block = {
            message: uri,
            type: 'voice',
            uri: uri
        };
        
        const newValue = [...value];
        newValue.splice(insertIndex, 0, voiceBlock);
        setValue(newValue);
        
        setTimeout(() => {
            const nextTextIndex = newValue.findIndex((block, idx) => idx > insertIndex && block.type === 'text');
            if (nextTextIndex === -1) {
                const newTextBlock: Block = { message: '', type: 'text' };
                const finalValue = [...newValue];
                finalValue.splice(insertIndex + 1, 0, newTextBlock);
                setValue(finalValue);
                setTimeout(() => {
                    inputsRef.current[insertIndex + 1]?.focus();
                }, 100);
            } else {
                inputsRef.current[nextTextIndex]?.focus();
            }
        }, 100);
    };

    const addVideoBlockToInput = (uri: string) => {
        let lastTextIndex = -1;
        for (let i = 0; i < value.length; i++) {
            if (value[i].type === 'text') {
                lastTextIndex = i;
            }
        }
        
        const insertIndex = lastTextIndex >= 0 ? lastTextIndex + 1 : value.length;
        
        const videoBlock: Block = {
            message: uri,
            type: 'ring',
            uri: uri
        };
        
        const newValue = [...value];
        newValue.splice(insertIndex, 0, videoBlock);
        setValue(newValue);
        
        setTimeout(() => {
            const nextTextIndex = newValue.findIndex((block, idx) => idx > insertIndex && block.type === 'text');
            if (nextTextIndex === -1) {
                const newTextBlock: Block = { message: '', type: 'text' };
                const finalValue = [...newValue];
                finalValue.splice(insertIndex + 1, 0, newTextBlock);
                setValue(finalValue);
                setTimeout(() => {
                    inputsRef.current[insertIndex + 1]?.focus();
                }, 100);
            } else {
                inputsRef.current[nextTextIndex]?.focus();
            }
        }, 100);
    };

    const stopVoiceRecording = async () => {
        if (!voiceRecordingRef.current) {
            stopPulseAnimation();
            setIsVoiceRecording(false);
            return;
        }

        try {
            setIsVoiceRecording(false);
            stopPulseAnimation();
            
            if (voiceTimerRef.current) {
                clearInterval(voiceTimerRef.current);
                voiceTimerRef.current = null;
            }

            await voiceRecordingRef.current.stopAndUnloadAsync();
            const uri = voiceRecordingRef.current.getURI();
            
            if (uri && voiceRecordingDuration > 0.5) {
                addVoiceBlockToInput(uri);
            } else if (voiceRecordingDuration <= 0.5) {
                Alert.alert('Recording too short', 'Please hold the microphone button longer to record.');
            }
            
            voiceRecordingRef.current = null;
            
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });

        } catch (error) {
            console.error('Error stopping voice recording:', error);
            stopPulseAnimation();
        } finally {
            setIsVoiceRecording(false);
        }
    };

    const removeVoiceBlock = (index: number) => {
        const updatedBlocks = value.filter((_, i) => i !== index);
        setValue(updatedBlocks);
    };

    const formatVoiceTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
    };

    const handleVoiceLongPress = () => {
        if (currentMessageType === CurrentMessageTypeImage.Voice) {
            startVoiceRecording();
        }
    };

    const handleVoicePressOut = () => {
        if (isVoiceRecording) {
            stopVoiceRecording();
        }
    };

    const handleCameraLongPress = () => {
        if (currentMessageType === CurrentMessageTypeImage.Video) {
            setShowRingRecorder(true);
            setIsHoldingVideoRecord(true);
        }
    };

    const handleCameraPressOut = () => {
        setIsHoldingVideoRecord(false);
        setTimeout(() => {
            setShowRingRecorder(false);
        }, 100);
    };

    const handleVideoRecorded = (uri: string, duration: number) => {
        console.log('🎥 Video recorded:', { uri, duration });
        
        if (uri) {
            console.log('✅ Adding video block to input');
            addVideoBlockToInput(uri);
        } else {
            console.log('❌ No URI received');
        }
        
        setShowRingRecorder(false);
        setIsHoldingVideoRecord(false);
    };

    const handleVideoRecorderDismiss = () => {
        setShowRingRecorder(false);
        setIsHoldingVideoRecord(false);
    };

    const handleMainButtonPress = () => {
        if (currentMessageType === CurrentMessageTypeImage.Voice) {
            setCurrentMessageType(CurrentMessageTypeImage.Video);
        } else {
            setCurrentMessageType(CurrentMessageTypeImage.Voice);
        }
    };

    const selectImage = async () => {
        const options: ImageLibraryOptions = { mediaType: 'mixed', quality: 1, selectionLimit: 1, includeBase64: false };
        const response = await launchImageLibrary(options);
        if (response.assets && response.assets.length > 0) {
            const urls: string[] = [];
            response.assets.forEach((asset) => urls.push(asset.uri as string));
            setImageUrl(urls);
            onSend(urls.map(uri => ({ message: uri, type: 'image' })));
        }
    };

    useEffect(() => {
        Animated.timing(animatedValue, { toValue: replyMessage ? 1 : 0, duration: 200, useNativeDriver: true }).start();
    }, [replyMessage, animatedValue]);

    useEffect(() => {
        return () => {
            if (voiceRecordingRef.current) {
                voiceRecordingRef.current.stopAndUnloadAsync().catch(() => {});
            }
            if (voiceTimerRef.current) {
                clearInterval(voiceTimerRef.current);
            }
            stopPulseAnimation();
        };
    }, []);

    const removeVideoBlock = (index: number) => {
        const updatedBlocks = value.filter((_, i) => i !== index);
        setValue(updatedBlocks);
    };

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
        if (e.nativeEvent.key === 'Backspace' && currentText.length === 0 && index > 0 && currentText !== "") {
            const updatedBlocks = [...value];
            updatedBlocks.splice(index, 1);
            setValue(updatedBlocks);

            setTimeout(() => {
                inputsRef.current[index - 1]?.focus();
            }, 40);
        }
    };

    const handleSend = () => {
        const hasContent = value.some(block => {
            if (block.type === 'text') {
                return block.message.trim().length > 0;
            }
            return true;
        });
        
        if (hasContent) {
            // Очищаем блоки от пустых текстовых блоков
            const blocksToSend = value.filter((block, index, array) => {
                // Пропускаем пустые текстовые блоки в начале и конце
                if (block.type === 'text' && block.message.trim() === '') {
                    // Если это единственный блок - оставляем
                    if (array.length === 1) return true;
                    // Если блок в середине и пустой - тоже оставляем (пользователь может ввести текст)
                    return true;
                }
                return true;
            });
            
            // Если есть данные для редактирования - вызываем onEditMessage
            if (editMessageData && onEditMessage) {
                console.log('✏️ Saving edited message:', editMessageData.id, blocksToSend);
                onEditMessage(editMessageData.id, blocksToSend);
                if (onCancelEdit) {
                    onCancelEdit();
                }
            } else {
                onSend(blocksToSend);
            }
            
            // Очищаем инпут
            setValue([{ message: '', type: 'text' }]);
            Keyboard.dismiss();
            if (isExpanded) setIsExpanded(false);
            onCancelReply();
            setShowPicker(false);
        }
    };


    const getReplyPreviewText = (reply: ReplyMessage): string => {
        try {
            const blocks: any[] = JSON.parse(reply.message);
            const textBlock = blocks.find((block: any) => block.type === 'text');
            return textBlock?.message || 'Message';
        } catch {
            return reply.message || 'Message';
        }
    };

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
                    case 'image': return '📷 photo';
                    case 'video': return '📹 video';
                    case 'voice': return '🎤 voice';
                    case 'audio': return '🎵 audio';
                    case 'sticker': return '😊 sticker';
                    default: return 'media';
                }
            }
            return null;
        } catch {
            return null;
        }
    };

    const showSendBlock = value.some(block => {
        if (block.type === 'text') {
            return block.message.trim().length > 0;
        }
        return true;
    });

    const hasChatPermission = permissionsToChat !== null;

    const openEmojiPicker = () => {
        Keyboard.dismiss();
        setShowPicker(true);
    };

    const closeEmojiPicker = () => {
        setShowPicker(false);
        const lastTextIndex = value.length - 1;
        if (lastTextIndex >= 0 && value[lastTextIndex].type === 'text') {
            setTimeout(() => {
                inputsRef.current[lastTextIndex]?.focus();
            }, 100);
        }
    };

    const toggleEmojiPicker = () => {
        if (showPicker) {
            closeEmojiPicker();
        } else {
            openEmojiPicker();
        }
    };

    const handleEmojiSelect = (emoji: { emoji: string }) => {
        let lastTextIndex = -1;
        for (let i = 0; i < value.length; i++) {
            if (value[i].type === 'text') {
                lastTextIndex = i;
            }
        }
        
        if (lastTextIndex >= 0) {
            const newValue = [...value];
            newValue[lastTextIndex] = {
                ...newValue[lastTextIndex],
                message: newValue[lastTextIndex].message + emoji.emoji
            };
            setValue(newValue);
        } else {
            const newBlock: Block = { message: emoji.emoji, type: 'text' };
            const newValue = [...value, newBlock];
            setValue(newValue);
        }
    };

    const handleInputFocus = () => {
        setIsFocused(true);
        if (showPicker) {
            setShowPicker(false);
        }
    };

    const handleInputBlur = () => {
        setIsFocused(false);
    };

    const cancelEdit = () => {
        if (onCancelEdit) {
            onCancelEdit();
        }
        setValue([{ message: '', type: 'text' }]);
    };

    if (!hasChatPermission) {
        return (
            <View style={styles.joinChatContainer}>
                <TouchableOpacity 
                    style={styles.joinChatButton}
                    onPress={onJoinChat}
                    activeOpacity={0.8}
                >
                    <FontAwesome5 name="sign-in-alt" size={20} color="#FFFFFF" />
                    <Text style={styles.joinChatText}>Join the chat</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.inputContainer}>
                
                {/* Режим редактирования */}
                {editMessageData && (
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
                        <View style={[styles.replyBorder, { backgroundColor: '#FFD93D' }]} />

                        <View style={styles.replyContent}>
                            <Text style={[styles.replyName, { color: '#FFD93D' }]} numberOfLines={1}>
                                ✏️ Editing message
                            </Text>
                            <Text style={styles.replyText} numberOfLines={1}>
                                {editMessageData.blocks.some(b => b.type === 'text') 
                                    ? editMessageData.blocks.find(b => b.type === 'text')?.message || 'Message'
                                    : 'Media message'}
                            </Text>
                        </View>
                        
                        <TouchableOpacity onPress={cancelEdit} style={styles.closeReplyButton} activeOpacity={0.7}>
                            <Ionicons name="close" size={20} color="rgba(255, 255, 255, 0.4)" />
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {replyMessage && !editMessageData && (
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
                                {replyMessage.is_my ? 'You' : (replyMessage.sender_name || 'User')}
                            </Text>
                            <Text style={styles.replyText} numberOfLines={2}>
                                {getReplyMediaType(replyMessage) || getReplyPreviewText(replyMessage)}
                            </Text>
                        </View>
                        
                        <TouchableOpacity onPress={onCancelReply} style={styles.closeReplyButton} activeOpacity={0.7}>
                            <Ionicons name="close" size={20} color="rgba(255, 255, 255, 0.4)" />
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {isOverflowing && (
                    <TouchableOpacity 
                        onPress={() => {
                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                            setIsExpanded(!isExpanded);
                        }}
                        activeOpacity={0.7}
                    >
                        <View style={styles.dragHandleContainer}>
                            <View style={[
                                styles.dragHandle,
                                isExpanded && styles.dragHandleActive
                            ]} />
                        </View>
                    </TouchableOpacity>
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
                            <View key={index}>
                                {block.type === 'ring' && block.uri ? (
                                    <View style={styles.videoBlockWrapper}>
                                        <VideoRingPlayer uri={block.uri} />
                                        <TouchableOpacity 
                                            onPress={() => removeVideoBlock(index)}
                                            style={styles.removeVideoButton}
                                        >
                                            <Ionicons name="close-circle" size={30} color="#FF3B30" />
                                        </TouchableOpacity>
                                    </View>
                                ) : block.type === 'voice' && block.uri ? (
                                    <View style={styles.voiceBlockWrapper}>
                                        <VoiceMessagePlayer 
                                            uri={block.uri} 
                                            messageId={`voice-${index}`}
                                        />
                                        <TouchableOpacity 
                                            onPress={() => removeVoiceBlock(index)}
                                            style={styles.removeVoiceButton}
                                        >
                                            <Ionicons name="close-circle" size={28} color="#FF3B30" />
                                        </TouchableOpacity>
                                    </View>
                                ) : block.type === 'text' ? (
                                    <TextInput
                                        ref={el => { inputsRef.current[index] = el; }}
                                        placeholder={index === 0 ? (replyMessage ? `Ответ ${replyMessage.sender_name || 'пользователю'}...` : "Напишите сообщение...") : ""}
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
                                        placeholderTextColor="rgba(255,255,255,0.33)"
                                        multiline={true} 
                                        blurOnSubmit={false}
                                        returnKeyType="next"
                                        onFocus={handleInputFocus}
                                        onBlur={handleInputBlur}
                                    />
                                ) : null}
                            </View>
                        ))}
                    </ScrollView>
                </View>
                
                {isVoiceRecording && (
                    <View style={styles.voiceRecordingBar}>
                        <View style={styles.recordingDot} />
                        <Text style={styles.voiceRecordingTime}>
                            Запись {formatVoiceTime(voiceRecordingDuration)}
                        </Text>
                        <Text style={styles.voiceRecordingHint}>Отпустите для отправки</Text>
                    </View>
                )}

                <View style={styles.buttonRow}>
                    <View style={styles.leftButtons}>
                        <TouchableOpacity style={styles.toolButton} onPress={selectImage} activeOpacity={0.6}>
                            <Ionicons name="attach-outline" size={22} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.toolButton, showPicker && styles.toolButtonActive]} 
                            activeOpacity={0.6} 
                            onPress={toggleEmojiPicker}
                        >
                            <FontAwesome5 name="smile" size={20} color={showPicker ? "#4ecdc4" : "#fff"} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.rightButtons}>
                        {isVoiceLoading ? (
                            <View style={styles.toolButton}>
                                <ActivityIndicator size="small" color="#4ecdc4" />
                            </View>
                        ) : showSendBlock ? (
                            <View style={{flexDirection: "row"}}>
                                <TouchableOpacity 
                                    style={[
                                        styles.recordButton,
                                        isVoiceRecording && styles.recordButtonActive,
                                    ]}
                                    onPress={handleMainButtonPress}
                                    onLongPress={currentMessageType === CurrentMessageTypeImage.Voice ? handleVoiceLongPress : handleCameraLongPress}
                                    onPressOut={currentMessageType === CurrentMessageTypeImage.Voice ? handleVoicePressOut : handleCameraPressOut}
                                    delayLongPress={250}
                                    activeOpacity={0.7}
                                >
                                    <Animated.View style={{ transform: [{ scale: isVoiceRecording ? pulseAnim : 1 }] }}>
                                        <FontAwesome 
                                            name={currentMessageType === CurrentMessageTypeImage.Voice ? "microphone" : "video-camera"} 
                                            size={20} 
                                            color={isVoiceRecording ? "#FF3B30" : editMessageData ? "#FFD93D" : "#fff"} 
                                        />
                                    </Animated.View>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    onPress={handleSend} 
                                    style={[
                                        styles.sendButton,
                                        editMessageData && styles.editSendButton
                                    ]} 
                                    activeOpacity={0.8}
                                >
                                    <Ionicons 
                                        name={editMessageData ? "checkmark-sharp" : "send-sharp"} 
                                        size={20} 
                                        color="#FFFFFF" 
                                    />
                                </TouchableOpacity>
                            </View>
                            
                        ) : (
                            <TouchableOpacity 
                                style={[
                                    styles.recordButton,
                                    isVoiceRecording && styles.recordButtonActive,
                                ]}
                                onPress={handleMainButtonPress}
                                onLongPress={currentMessageType === CurrentMessageTypeImage.Voice ? handleVoiceLongPress : handleCameraLongPress}
                                onPressOut={currentMessageType === CurrentMessageTypeImage.Voice ? handleVoicePressOut : handleCameraPressOut}
                                delayLongPress={250}
                                activeOpacity={0.7}
                            >
                                <Animated.View style={{ transform: [{ scale: isVoiceRecording ? pulseAnim : 1 }] }}>
                                    <FontAwesome 
                                        name={currentMessageType === CurrentMessageTypeImage.Voice ? "microphone" : "video-camera"} 
                                        size={20} 
                                        color={isVoiceRecording ? "#FF3B30" : "#FFFFFF"} 
                                    />
                                </Animated.View>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            {showPicker && (
                <View style={[
                    styles.emojiContainer,
                    { height: 300 + (Platform.OS === 'ios' ? 34 : 0) }
                ]}>
                    <View style={styles.emojiHandle} />
                    <EmojiPicker 
                        height={300}
                        onEmojiSelect={handleEmojiSelect}
                    />
                    <TouchableOpacity 
                        style={styles.emojiCloseButton}
                        onPress={closeEmojiPicker}
                    >
                        <Ionicons name="chevron-down" size={24} color="#6b7280" />
                    </TouchableOpacity>
                </View>
            )}

            <VideoRingRecorder
                visible={showRingRecorder}
                isHolding={isHoldingVideoRecord}
                onRecorded={handleVideoRecorded}
                onDismiss={handleVideoRecorderDismiss}
            />
        </View>
    );
});

InputFormation.displayName = 'InputFormation';

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: 'transparent',
    },
    inputContainer: {
        alignSelf: 'center',
        backgroundColor: '#181b22',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.09)',
        width: '96%',
        paddingTop: 4,
        paddingHorizontal: 4,
        marginBottom: 8,
        overflow: 'hidden',
    },
    dragHandleContainer: {
        alignItems: 'center',
        paddingVertical: 6,
        marginBottom: 0,
    },
    dragHandle: {
        width: 36,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    dragHandleActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.5)',
    },
    textInputWrapper: {
        minHeight: 36,
        maxHeight: 120,
        paddingHorizontal: 10,
        paddingTop: 4,
    },
    textInputWrapperExpanded: {
        maxHeight: 290,
        minHeight: 120,
    },
    inputBody: {
        color: 'rgba(255, 255, 255, 0.81)',
        paddingHorizontal: 4,
        paddingVertical: 6,
        fontSize: 16,
        fontFamily: 'MyCustomFont',
        minHeight: 32,
        maxHeight: 118,
        lineHeight: 22,
        textAlignVertical: 'top',
        backgroundColor: 'transparent',
    },
    inputBodyExpanded: {
        maxHeight: 290,
        minHeight: 118,
    },
    inputFocused: {},
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.06)',
        paddingHorizontal: 6,
        paddingVertical: 4,
        minHeight: 40,
    },
    leftButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    rightButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    toolButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
    },
    toolButtonActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    recordButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
    },
    recordButtonActive: {
        backgroundColor: 'rgba(255, 59, 48, 0.12)',
    },
    sendButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
        backgroundColor: '#4ecdc4',
    },
    editSendButton: {
        backgroundColor: '#FFD93D',
    },
    voiceRecordingBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 59, 48, 0.15)',
        backgroundColor: 'rgba(255, 59, 48, 0.06)',
    },
    voiceRecordingTime: {
        color: '#FF3B30',
        fontSize: 14,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
    },
    voiceRecordingHint: {
        color: 'rgba(255,255,255,0.35)',
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        marginLeft: 'auto',
    },
    replyContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10,
        marginHorizontal: 4,
        marginTop: 4,
        marginBottom: 2,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 8,
    },
    replyBorder: {
        width: 3,
        height: '85%',
        backgroundColor: '#4ecdc4',
        borderRadius: 2,
    },
    replyContent: {
        flex: 1,
        paddingLeft: 10,
        justifyContent: 'center',
    },
    replyName: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
        color: '#4ecdc4',
        marginBottom: 1,
    },
    replyText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.45)',
    },
    closeReplyButton: {
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 4,
    },
    recordingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF3B30',
    },
    voiceBlockWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 6,
        paddingHorizontal: 4,
        marginVertical: 2,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 8,
    },
    removeVoiceButton: {
        padding: 4,
        marginLeft: 4,
    },
    videoBlockWrapper: {
        position: 'relative',
        alignItems: 'center',
        paddingVertical: 8,
        width: '100%',
    },
    removeVideoButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        padding: 4,
        zIndex: 10,
    },
    joinChatContainer: {
        marginBottom: 20,
        alignSelf: 'center',
        width: '96%',
    },
    joinChatButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 24,
        gap: 12,
    },
    joinChatText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
    },
    emojiContainer: {
        backgroundColor: '#2f3437',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.08)',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        paddingTop: 8,
        width: '100%',
        position: 'relative',
    },
    emojiHandle: {
        width: 36,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignSelf: 'center',
        marginBottom: 4,
    },
    emojiCloseButton: {
        position: 'absolute',
        top: 8,
        right: 12,
        padding: 8,
        zIndex: 10,
    },
});

export default InputFormation;
