// @/components/ui/appAlert/AppAlert.tsx
import { Ionicons } from "@expo/vector-icons";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    Animated,
    Easing,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export type AppAlertType = "success" | "error" | "warning" | "info" | "confirm";

export type AppAlertButtonVariant = "primary" | "secondary" | "destructive" | "ghost";

export type AppAlertButton = {
    text: string;
    onPress?: () => void;
    variant?: AppAlertButtonVariant;
    /** If true, the alert will not close automatically when this button is pressed */
    keepOpen?: boolean;
};

export type AppAlertDetail = {
    label: string;
    value: string;
};

export type AppAlertOptions = {
    type?: AppAlertType;
    title: string;
    message?: string;
    details?: AppAlertDetail[];
    buttons?: AppAlertButton[];
    /** Tap on backdrop closes the alert. Default: true */
    dismissible?: boolean;
    /** Called after the alert is closed (by any means) */
    onClose?: () => void;
};

type AppAlertProps = AppAlertOptions & {
    visible: boolean;
    onRequestClose: () => void;
};

const TYPE_CONFIG: Record<
    AppAlertType,
    {
        icon: keyof typeof Ionicons.glyphMap;
        color: string;
        ring: string;
        defaultTitle: string;
    }
> = {
    success: { icon: "checkmark-circle", color: "#22c55e", ring: "rgba(34, 197, 94, 0.16)", defaultTitle: "Success" },
    error: { icon: "close-circle", color: "#ef4444", ring: "rgba(239, 68, 68, 0.16)", defaultTitle: "Something went wrong" },
    warning: { icon: "alert-circle", color: "#f59e0b", ring: "rgba(245, 158, 11, 0.16)", defaultTitle: "Warning" },
    info: { icon: "information-circle", color: "#3b82f6", ring: "rgba(59, 130, 246, 0.16)", defaultTitle: "Notice" },
    confirm: { icon: "help-circle", color: "#8b5cf6", ring: "rgba(139, 92, 246, 0.16)", defaultTitle: "Confirm" },
};

const BUTTON_STYLES: Record<
    AppAlertButtonVariant,
    { container: object; text: object }
> = {
    primary: {
        container: { backgroundColor: "#3b82f6", borderWidth: 0 },
        text: { color: "#fff" },
    },
    secondary: {
        container: { backgroundColor: "#151820", borderWidth: 1, borderColor: "#222732" },
        text: { color: "#e5e7eb" },
    },
    destructive: {
        container: { backgroundColor: "#1c1013", borderWidth: 1, borderColor: "#3f1d21" },
        text: { color: "#ef4444" },
    },
    ghost: {
        container: { backgroundColor: "transparent", borderWidth: 0 },
        text: { color: "#9ca3af" },
    },
};

export function AppAlert({
    visible,
    type = "info",
    title,
    message,
    details,
    buttons,
    dismissible = true,
    onClose,
    onRequestClose,
}: AppAlertProps) {
    const config = TYPE_CONFIG[type] ?? TYPE_CONFIG.info;

    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const cardOpacity = useRef(new Animated.Value(0)).current;
    const cardScale = useRef(new Animated.Value(0.96)).current;
    const cardTranslateY = useRef(new Animated.Value(12)).current;

    useEffect(() => {
        if (visible) {
            backdropOpacity.setValue(0);
            cardOpacity.setValue(0);
            cardScale.setValue(0.96);
            cardTranslateY.setValue(12);

            const raf = requestAnimationFrame(() => {
                Animated.timing(backdropOpacity, {
                    toValue: 1,
                    duration: 200,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }).start();

                Animated.parallel([
                    Animated.timing(cardOpacity, {
                        toValue: 1,
                        duration: 220,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                    Animated.spring(cardScale, {
                        toValue: 1,
                        damping: 18,
                        stiffness: 220,
                        mass: 0.8,
                        useNativeDriver: true,
                    }),
                    Animated.timing(cardTranslateY, {
                        toValue: 0,
                        duration: 220,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                ]).start();
            });

            return () => cancelAnimationFrame(raf);
        }

        Animated.parallel([
            Animated.timing(backdropOpacity, {
                toValue: 0,
                duration: 160,
                easing: Easing.in(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(cardOpacity, {
                toValue: 0,
                duration: 160,
                easing: Easing.in(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(cardScale, {
                toValue: 0.98,
                duration: 160,
                easing: Easing.in(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [visible, backdropOpacity, cardOpacity, cardScale, cardTranslateY]);

    const handleClose = useCallback(
        (after?: () => void) => {
            onRequestClose();
            after?.();
            onClose?.();
        },
        [onClose, onRequestClose]
    );

    const resolvedButtons: AppAlertButton[] =
        buttons && buttons.length > 0
            ? buttons
            : [{ text: "OK", variant: "primary" }];

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            hardwareAccelerated
            onRequestClose={() => {
                if (dismissible) handleClose();
            }}
        >
            <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={() => {
                        if (dismissible) handleClose();
                    }}
                    accessibilityLabel="Close dialog"
                />
            </Animated.View>

            <View style={styles.centerWrap} pointerEvents="box-none">
                <Animated.View
                    accessibilityRole="alert"
                    style={[
                        styles.card,
                        {
                            opacity: cardOpacity,
                            transform: [
                                { translateY: cardTranslateY },
                                { scale: cardScale },
                            ],
                        },
                    ]}
                >
                    <View style={[styles.iconRing, { backgroundColor: config.ring }]}>
                        <Ionicons name={config.icon} size={30} color={config.color} />
                    </View>

                    <Text style={styles.title}>{title || config.defaultTitle}</Text>

                    {message ? <Text style={styles.message}>{message}</Text> : null}

                    {details && details.length > 0 ? (
                        <View style={styles.detailsBox}>
                            {details.map((d, i) => (
                                <View
                                    key={`${d.label}-${i}`}
                                    style={[
                                        styles.detailRow,
                                        i === details.length - 1 && styles.detailRowLast,
                                    ]}
                                >
                                    <Text style={styles.detailLabel}>{d.label}</Text>
                                    <Text style={styles.detailValue} numberOfLines={3}>
                                        {d.value}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ) : null}

                    <View style={styles.buttonsRow}>
                        {resolvedButtons.map((btn, i) => {
                            const variant = btn.variant ?? (i === 0 ? "secondary" : "primary");
                            const btnStyle = BUTTON_STYLES[variant];
                            return (
                                <TouchableOpacity
                                    key={`${btn.text}-${i}`}
                                    style={[styles.button, btnStyle.container]}
                                    activeOpacity={0.85}
                                    onPress={() => {
                                        if (btn.keepOpen) {
                                            btn.onPress?.();
                                            return;
                                        }
                                        handleClose(btn.onPress);
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel={btn.text}
                                >
                                    <Text style={[styles.buttonText, btnStyle.text]}>
                                        {btn.text}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}

/* ---------- Imperative API ---------- */

type AppAlertContextValue = {
    show: (options: AppAlertOptions) => void;
    hide: () => void;
};

const AppAlertContext = createContext<AppAlertContextValue | null>(null);

type QueueItem = AppAlertOptions & { id: number };

export function AppAlertProvider({ children }: { children: React.ReactNode }) {
    const [current, setCurrent] = useState<QueueItem | null>(null);
    const [visible, setVisible] = useState(false);
    const queueRef = useRef<QueueItem[]>([]);
    const idRef = useRef(0);

    const showNext = useCallback(() => {
        const next = queueRef.current.shift();
        if (!next) {
            setCurrent(null);
            return;
        }
        setCurrent(next);
        setVisible(true);
    }, []);

    const show = useCallback(
        (options: AppAlertOptions) => {
            idRef.current += 1;
            const item: QueueItem = { ...options, id: idRef.current };

            if (current || visible) {
                queueRef.current.push(item);
                return;
            }

            setCurrent(item);
            setVisible(true);
        },
        [current, visible]
    );

    const hide = useCallback(() => {
        setVisible(false);
    }, []);

    const handleRequestClose = useCallback(() => {
        setVisible(false);
    }, []);

    const handleAfterClose = useCallback(() => {
        current?.onClose?.();
        // Даём анимации закрытия доиграть и показываем следующий из очереди
        setTimeout(() => {
            showNext();
        }, 180);
    }, [current, showNext]);

    const value = useMemo<AppAlertContextValue>(() => ({ show, hide }), [show, hide]);

    return (
        <AppAlertContext.Provider value={value}>
            {children}
            {current ? (
                <AppAlert
                    visible={visible}
                    type={current.type}
                    title={current.title}
                    message={current.message}
                    details={current.details}
                    buttons={current.buttons}
                    dismissible={current.dismissible}
                    onClose={handleAfterClose}
                    onRequestClose={handleRequestClose}
                />
            ) : null}
        </AppAlertContext.Provider>
    );
}

export function useAppAlert(): AppAlertContextValue {
    const ctx = useContext(AppAlertContext);
    if (!ctx) {
        throw new Error("useAppAlert must be used within AppAlertProvider");
    }
    return ctx;
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0, 0, 0, 0.72)",
    },
    centerWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
    },
    card: {
        width: "100%",
        maxWidth: 420,
        backgroundColor: "#131720",
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#1e222b",
        padding: 24,
        alignItems: "center",
    },
    iconRing: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    title: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "700",
        textAlign: "center",
        letterSpacing: 0.2,
        marginBottom: 8,
    },
    message: {
        color: "#9ca3af",
        fontSize: 14,
        lineHeight: 20,
        textAlign: "center",
        marginBottom: 4,
    },
    detailsBox: {
        width: "100%",
        backgroundColor: "#0f1218",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#1a1e26",
        paddingHorizontal: 14,
        paddingVertical: 4,
        marginTop: 14,
        marginBottom: 4,
    },
    detailRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#1a1e26",
    },
    detailRowLast: {
        borderBottomWidth: 0,
    },
    detailLabel: {
        color: "#6b7280",
        fontSize: 12,
        fontWeight: "600",
        flexShrink: 0,
        maxWidth: "45%",
    },
    detailValue: {
        color: "#e5e7eb",
        fontSize: 13,
        fontWeight: "600",
        flex: 1,
        textAlign: "right",
    },
    buttonsRow: {
        width: "100%",
        flexDirection: "row",
        gap: 10,
        marginTop: 20,
    },
    button: {
        flex: 1,
        minHeight: 46,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 14,
    },
    buttonText: {
        fontSize: 14,
        fontWeight: "700",
        letterSpacing: 0.3,
    },
});
