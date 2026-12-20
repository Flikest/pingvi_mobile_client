import { getToken } from "@/tokens/tokenStorage";
import React, {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

export type ExchangeName = "bybit" | "okx" | "binance" | string;

export interface CandleStreamDataset {
    time: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume: string;
    confirm: boolean;
}

export interface QuotesMessage {
    instrument: string;
    data: CandleStreamDataset[];
}

export interface ExchangeCall {
    operation: "subscribe" | "unsubscribe" | "pong";
    exchange?: ExchangeName;
    instrument?: string;
    timeframe?: string;
}

export type ExchangeQuotesHandler = (quotes: QuotesMessage) => void;

interface WebSocketExchangeContextType {
    isReady: boolean;
    sendCall: (call: ExchangeCall) => void;
    subscribeToQuotes: (
        exchange: ExchangeName,
        instrument: string,
        timeframe: string
    ) => void;
    unsubscribeFromQuotes: (
        exchange: ExchangeName,
        instrument: string,
        timeframe: string
    ) => void;
    addListener: (handler: ExchangeQuotesHandler) => () => void;
}

export const WebSocketExchangeContext = createContext<
    WebSocketExchangeContextType | undefined
>(undefined);

interface WebSocketExchangeProviderProps {
    children: ReactNode;
    wsUrl?: string;
}

export const WebSocketExchangeProvider = ({
    children,
    wsUrl = "ws://192.168.0.110:8082/v1/wallet/ws", // Поправьте путь на ваш роут Handshake
}: WebSocketExchangeProviderProps) => {
    const [isReady, setIsReady] = useState(false);
    const [accessToken, setAccessToken] = useState<string>("");

    const ws = useRef<WebSocket | null>(null);
    const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const reconnectAttempts = useRef(0);
    const connectingRef = useRef(false);

    const listenersRef = useRef(new Set<ExchangeQuotesHandler>());
    // Храним активные подписки для автоматического восстановления после обрыва связи
    const activeSubsRef = useRef(
        new Map<string, { exchange: ExchangeName; instrument: string; timeframe: string }>()
    );

    const addListener = useCallback((handler: ExchangeQuotesHandler) => {
        listenersRef.current.add(handler);
        return () => {
            listenersRef.current.delete(handler);
        };
    }, []);

    useEffect(() => {
        const loadToken = async () => {
            const token = await getToken("access_token");
            setAccessToken(token || "");
        };
        loadToken();
    }, []);

    const sendCall = useCallback((call: ExchangeCall) => {
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify(call));
        } else {
            console.warn("[ExchangeWS] Соединение не готово, пропуск:", call.operation);
        }
    }, []);

    const subscribeToQuotes = useCallback(
        (exchange: ExchangeName, instrument: string, timeframe: string) => {
            const key = `${exchange}:${instrument}:${timeframe}`;
            activeSubsRef.current.set(key, { exchange, instrument, timeframe });

            sendCall({
                operation: "subscribe",
                exchange,
                instrument,
                timeframe,
            });
        },
        [sendCall]
    );

    const unsubscribeFromQuotes = useCallback(
        (exchange: ExchangeName, instrument: string, timeframe: string) => {
            const key = `${exchange}:${instrument}:${timeframe}`;
            activeSubsRef.current.delete(key);

            sendCall({
                operation: "unsubscribe",
                exchange,
                instrument,
                timeframe,
            });
        },
        [sendCall]
    );

    const connectWebSocket = useCallback((): WebSocket | null => {
        if (!accessToken) return null;
        if (connectingRef.current) return null;
        connectingRef.current = true;

        if (ws.current) {
            ws.current.onopen = null;
            ws.current.onmessage = null;
            ws.current.onclose = null;
            ws.current.onerror = null;
            ws.current.close();
            ws.current = null;
        }

        

        // В React Native WebSocket поддерживает передачу заголовков 3-м аргументом
        const socket = new (WebSocket as any)(wsUrl, null, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        }) as WebSocket;

        ws.current = socket;

        socket.onopen = () => {
            connectingRef.current = false;
            setIsReady(true);
            reconnectAttempts.current = 0;
            

            // Восстанавливаем все подписки, которые были открыты до реконнекта
            activeSubsRef.current.forEach(({ exchange, instrument, timeframe }) => {
                socket.send(
                    JSON.stringify({
                        operation: "subscribe",
                        exchange,
                        instrument,
                        timeframe,
                    })
                );
            });
        };

        socket.onmessage = (event) => {
            const raw = event.data;
            if (typeof raw !== "string") return;

            // Бэкенд шлет JSON-строку "ping" каждые 5 секунд -> отвечаем { operation: "pong" }
            if (raw === '"ping"' || raw === "ping") {
                if (socket.readyState === WebSocket.OPEN) {
                    socket.send(JSON.stringify({ operation: "pong" }));
                }
                return;
            }

            try {
                const parsed = JSON.parse(raw) as QuotesMessage;
                if (parsed && parsed.instrument && Array.isArray(parsed.data)) {
                    for (const handler of listenersRef.current) {
                        try {
                            handler(parsed);
                        } catch (e) {
                            console.warn("[ExchangeWS] listener error", e);
                        }
                    }
                }
            } catch (error) {
                console.warn("[ExchangeWS] parse failed:", raw.slice(0, 200), error);
            }
        };

        socket.onclose = (e) => {
            connectingRef.current = false;
            setIsReady(false);
            const isCurrent = ws.current === socket;
            if (!isCurrent) return;

            if (reconnectAttempts.current < 10) {
                const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
                reconnectAttempts.current += 1;
                reconnectTimeout.current = setTimeout(() => {
                    connectWebSocket();
                }, delay);
            }
        };

        socket.onerror = () => {
            console.warn("[ExchangeWS] Error event");
        };

        return socket;
    }, [accessToken, wsUrl]);

    useEffect(() => {
        const created = connectWebSocket();

        return () => {
            if (reconnectTimeout.current) {
                clearTimeout(reconnectTimeout.current);
                reconnectTimeout.current = null;
            }
            if (created) {
                created.onopen = null;
                created.onmessage = null;
                created.onclose = null;
                created.onerror = null;
                try {
                    created.close();
                } catch {}
            }
            if (ws.current === created) ws.current = null;
            connectingRef.current = false;
        };
    }, [connectWebSocket]);

    const contextValue = useMemo(
        () => ({
            isReady,
            sendCall,
            subscribeToQuotes,
            unsubscribeFromQuotes,
            addListener,
        }),
        [isReady, sendCall, subscribeToQuotes, unsubscribeFromQuotes, addListener]
    );

    return (
        <WebSocketExchangeContext.Provider value={contextValue}>
            {children}
        </WebSocketExchangeContext.Provider>
    );
};

export const useExchangeWebSocket = () => {
    const context = useContext(WebSocketExchangeContext);
    if (!context) {
        throw new Error(
            "useExchangeWebSocket должен использоваться внутри WebSocketExchangeProvider"
        );
    }
    return context;
};
