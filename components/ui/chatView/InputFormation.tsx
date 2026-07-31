import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Animated,
    Image,
    Keyboard,
    LayoutAnimation,
    StyleSheet,
    TextInput, TouchableOpacity,
    View
} from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { ImageLibraryOptions, launchImageLibrary } from 'react-native-image-picker';
import { CurrentMessageTypeImage } from './types';

export type Block = {
    message: string;
    type: string;
};

interface InputFormationProps {
    onSend: (blocks: Block[]) => void;
    answerMessage?: { is_my: boolean; message: string } | null;
    onCancelAnswer: () => void;
}

export const InputFormation = React.memo(({ 
    onSend,
    answerMessage,
    onCancelAnswer,
}: InputFormationProps) => {
    const [currentMessageType, setCurrentMessageType] = useState<string>(CurrentMessageTypeImage.Voice);
    
    const [value, setValue] = useState<Block[]>([{ message: '', type: 'text' }]);
    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [isOverflowing, setIsOverflowing] = useState<boolean>(false);
    const [imageUrl, setImageUrl] = useState<string[]>();

    const inputsRef = useRef<{ [key: number]: TextInput | null }>({});
    const selectionsRef = useRef<{ [key: number]: number }>({});
    const animatedValue = useRef(new Animated.Value(0)).current;

    const selectImage = async () => {
        const options: ImageLibraryOptions = { mediaType: 'mixed', quality: 1, selectionLimit: 1, includeBase64: false };
        const response = await launchImageLibrary(options);
        if (response.assets && response.assets.length > 0) {
            const urls: string[] = [];
            response.assets.forEach((asset) => urls.push(asset.uri as string));
            setImageUrl(urls);
        }
    };

    useEffect(() => {
        Animated.timing(animatedValue, { toValue: answerMessage ? 1 : 0, duration: 200, useNativeDriver: true }).start();
    }, [answerMessage, animatedValue]);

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
        console.log(value)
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
        }
    };

    const onRecordVoice = () => { console.log("Recording voice..."); };
    const onRecordRing = () => { console.log("Recording ring..."); };

    const panGesture = Gesture.Pan()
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
        });

    const showSendBlock = value.some(block => block.message.trim().length > 0);
        return (
            <View style={styles.inputContainer}>
                
                {/* ПАНЕЛЬ ОТВЕТА НА СООБЩЕНИЕ */}
                {answerMessage && (
                    <Animated.View style={[
                        styles.replyContainer,
                        {
                            opacity: animatedValue,
                            transform: [{
                                translateY: animatedValue.interpolate({
                                    inputRange: Array.of(0, 1),
                                    outputRange: Array.of(15, 0)
                                })
                            }]
                        }
                    ]}>
                        <View style={styles.replyBorder} />

                        <View style={styles.replyContent}>
                            {(() => {
                                const RNText = Text as any;
                                return (
                                    <>
                                        <RNText style={styles.replyName} numberOfLines={1}>
                                            {answerMessage.is_my ? "you" : "answer on message"}
                                        </RNText>
                                        <RNText style={styles.replyText} numberOfLines={1}>
                                            {answerMessage.message}
                                        </RNText>
                                    </>
                                );
                            })()}
                        </View>
                        <TouchableOpacity onPress={onCancelAnswer} style={styles.closeReplyButton}>
                            <Image 
                                source={{ uri: "https://flaticon.com" }} 
                                style={styles.closeIcon} 
                            />
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {isOverflowing && (
                    <GestureDetector gesture={panGesture}>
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
                                placeholder={index === 0 ? "Сообщение" : ""}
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
                        <TouchableOpacity style={styles.iconButton} onPress={onRecordRing} activeOpacity={0.7}>
                            <Image source={{ uri: CurrentMessageTypeImage.Sticker }} style={styles.sendImage} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.rightButtons}>
                        {showSendBlock ? (
                            <>
                                <TouchableOpacity onPress={onRecordVoice} style={styles.iconButton} activeOpacity={0.7}>
                                    <Image source={{ uri: CurrentMessageTypeImage.Voice }} style={styles.sendImage} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onRecordRing} style={styles.iconButton} activeOpacity={0.7}>
                                    <Image source={{ uri: CurrentMessageTypeImage.Video }} style={styles.sendImage} />
                                </TouchableOpacity>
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
});
