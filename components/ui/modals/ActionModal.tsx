import React, { useEffect, useState } from "react"
import { Animated, Pressable, StyleSheet, Text, View } from "react-native"

export enum modalType {
    high = "high",
    medium = "medium",
    low = "low"
}

export function ActionModal(
    props: {
        type: modalType
        icon: React.ReactNode
        message: string
        visible: boolean
        onClose: () => void
        onOk?: () => void
    }
) {
    const [isVisible, setIsVisible] = useState(props.visible)
    const slideAnim = useState(new Animated.Value(0))[0]
    const fadeAnim = useState(new Animated.Value(0))[0]

    useEffect(() => {
        setIsVisible(props.visible)
    }, [props.visible])

    useEffect(() => {
        if (isVisible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    tension: 80,
                    friction: 12,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                })
            ]).start()
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                })
            ]).start()
        }
    }, [isVisible])

    const handleClose = () => {
        setIsVisible(false)
        props.onClose()
    }

    const handleOk = () => {
        if (props.onOk) {
            props.onOk()
        }
        handleClose()
    }

    const getSlidePosition = () => {
        switch (props.type) {
            case modalType.high:
                return {
                    transform: [
                        {
                            translateY: slideAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-100, 0],
                            })
                        }
                    ],
                }
            case modalType.low:
                return {
                    transform: [
                        {
                            translateY: slideAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [100, 0],
                            })
                        }
                    ],
                }
            case modalType.medium:
                return {
                    transform: [
                        {
                            scale: slideAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.9, 1],
                            })
                        }
                    ],
                }
            default:
                return {}
        }
    }

    const containerStyle = {
        backgroundColor: '#2c2c2e',
        borderColor: 'rgba(255,255,255,0.08)',
    }

    const iconContainerStyle = {
        backgroundColor: 'rgba(255,255,255,0.05)',
    }

    const textStyle = {
        color: '#ffffff',
    }

    const buttonStyle = {
        backgroundColor: '#007aff',
    }

    if (!isVisible) return null

    if (props.type === modalType.high || props.type === modalType.low) {
        return (
            <Animated.View 
                style={[
                    styles.overlayTransparent,
                    props.type === modalType.high ? styles.positionTop : styles.positionBottom,
                    { opacity: fadeAnim }
                ]}
                pointerEvents="none"
            >
                <Animated.View 
                    style={[
                        styles.modalContainer,
                        containerStyle,
                        getSlidePosition(),
                        props.type === modalType.high ? styles.topContainer : styles.bottomContainer,
                    ]}
                    pointerEvents="auto"
                >
                    <View style={[styles.iconContainer, iconContainerStyle]}>
                        {props.icon}
                    </View>

                    <Text style={[styles.baseText, textStyle]}>
                        {props.message}
                    </Text>
                </Animated.View>
            </Animated.View>
        )
    }

    return (
        <Animated.View 
            style={[
                styles.positionCenter,
                { opacity: fadeAnim }
            ]}
            pointerEvents="box-none"
        >
            <Pressable 
                style={styles.overlayPressable}
                onPress={handleClose}
            />
            <Animated.View 
                style={[
                    styles.modalContainer,
                    styles.centerContainer,
                    containerStyle,
                    getSlidePosition(),
                ]}
                pointerEvents="auto"
            >
                <View style={[styles.iconContainer, styles.iconMedium, iconContainerStyle]}>
                    {props.icon}
                </View>

                <Text style={[styles.centerText, textStyle]}>
                    {props.message}
                </Text>

                <Pressable 
                    onPress={handleOk}
                    style={({ pressed }) => [
                        styles.okButton,
                        buttonStyle,
                        { opacity: pressed ? 0.7 : 1 }
                    ]}
                >
                    <Text style={styles.okButtonText}>OK</Text>
                </Pressable>
            </Animated.View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    overlayTransparent: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: 'transparent',
    },

    positionTop: {
        top: 0,
        paddingTop: 0,
        zIndex: 999,
    },

    positionBottom: {
        bottom: 0,
        paddingBottom: 40,
        zIndex: 999,
    },

    positionCenter: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 999,
    },

    overlayPressable: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },

    modalContainer: {
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        marginHorizontal: 16,
    },

    topContainer: {
        width: '100%',
        maxWidth: 400,
        alignSelf: 'center',
        flexDirection: 'row',
        justifyContent: 'flex-start',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
        minHeight: 56,
    },

    bottomContainer: {
        width: '100%',
        maxWidth: 400,
        alignSelf: 'center',
        flexDirection: 'row',
        justifyContent: 'flex-start',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
        minHeight: 56,
    },

    centerContainer: {
        width: '85%',
        maxWidth: 300,
        padding: 24,
        paddingTop: 28,
        paddingBottom: 24,
        gap: 16,
        alignItems: 'center',
    },

    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
        flexShrink: 0,
    },

    iconMedium: {
        width: 48,
        height: 48,
        borderRadius: 24,
        marginBottom: 4,
    },

    baseText: {
        fontFamily: "MyCustomFont",
        letterSpacing: 0.2,
        lineHeight: 20,
        flex: 1,
        flexWrap: "wrap",
        fontSize: 14,
        fontWeight: '500',
    },

    centerText: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        fontWeight: '500',
        color: '#ffffff',
        textAlign: 'center',
        lineHeight: 24,
        letterSpacing: 0.2,
        marginVertical: 4,
        paddingHorizontal: 4,
    },

    okButton: {
        paddingVertical: 10,
        paddingHorizontal: 32,
        borderRadius: 10,
        marginTop: 8,
        minWidth: 120,
        alignItems: 'center',
    },

    okButtonText: {
        color: '#ffffff',
        fontSize: 15,
        fontFamily: "MyCustomFont",
        fontWeight: '600',
        letterSpacing: 0.3,
    },
})
