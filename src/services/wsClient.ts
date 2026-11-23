import { WsMessage, WsConnectionState, WsConnectionContextType } from './wsTypes';
import { useEffect, useRef, useState, useCallback } from 'react';

export const WsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<WsConnectionState>('disconnected');
  const [lastMessage, setLastMessage] = useState<WsMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingQueueRef = useRef<WsMessage[]>([]);
  const isConnectingRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);

  const connect = useCallback((sessionId: string) => {
    sessionIdRef.current = sessionId;
    isConnectingRef.current = true;
    setState('connecting');
    setError(null);

    const wsUrl = `ws://192.168.0.110:8082/ws/${sessionId}`;

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        setState('connected');
        isConnectingRef.current = false;
        processPendingQueue();
      };

      wsRef.current.onmessage = (event) => {
        try {
          const rawData = event.data;
          let data: any;
          try {
            data = JSON.parse(rawData);
          } catch (e) {
            return;
          }

          const message: WsMessage = {
            operation: data.operation,
            message: data.message ? {
              id: data.message.id || '',
              channel_id: data.message.channel_id,
              chat_id: data.message.chat_id || '',
              sender_id: data.message.sender_id || '',
              message: data.message.message || '',
              is_my: data.message.is_my || false,
              is_system: data.message.is_system || false,
              reply_to_id: data.message.reply_to_id,
              created_at: data.message.created_at || new Date().toISOString(),
              updated_at: data.message.updated_at,
            } : {
              id: '',
              chat_id: '',
              sender_id: '',
              message: '',
              is_my: false,
              is_system: false,
              created_at: new Date().toISOString(),
            },
            reaction: data.reaction ? {
              id: data.reaction.id || '',
              chat_id: data.reaction.chat_id || '',
              user_id: data.reaction.user_id || '',
              message_id: data.reaction.message_id || '',
              reaction: data.reaction.reaction || '',
              sended_at: data.reaction.sended_at || '',
            } : undefined,
            status: data.status,
            statuses: data.statuses,
            channel_id: data.channel_id,
          };

          setLastMessage(message);
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      wsRef.current.onclose = (event) => {
        setState('disconnected');
        isConnectingRef.current = false;
        setTimeout(() => {
          if (sessionIdRef.current && wsRef.current?.readyState !== WebSocket.OPEN) {
            connect(sessionIdRef.current);
          }
        }, 3000);
      };

      wsRef.current.onerror = (event) => {
        setState('error');
        setError('WebSocket connection error');
        isConnectingRef.current = false;
      };
    } catch (err) {
      setState('error');
      setError('Failed to create WebSocket connection');
      isConnectingRef.current = false;
    }
  }, []);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setState('disconnected');
    setLastMessage(null);
    setError(null);
  }, []);

  const send = useCallback((msg: Omit<WsMessage, 'operation'> & { operation: WsOperation }) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      pendingQueueRef.current.push(msg as WsMessage);
      return false;
    }

    try {
      const payload = {
        operation: msg.operation,
        message: msg.message,
        reaction: msg.reaction,
        status: msg.status,
        statuses: msg.statuses,
        channel_id: msg.channel_id,
      };

      wsRef.current.send(JSON.stringify(payload));
      return true;
    } catch (err) {
      console.error('Error sending WebSocket message:', err);
      pendingQueueRef.current.push(msg as WsMessage);
      return false;
    }
  }, []);

  const joinChat = useCallback((chatId: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return false;
    }

    const joinMsg: WsMessage = {
      operation: 'switch_community',
      message: {
        chat_id: chatId,
        sender_id: '',
        message: '',
        is_my: false,
        is_system: false,
        created_at: new Date().toISOString(),
      },
    };

    return send(joinMsg);
  }, [send]);

  const processPendingQueue = useCallback(() => {
    while (pendingQueueRef.current.length > 0) {
      const msg = pendingQueueRef.current.shift();
      if (msg && wsRef.current?.readyState === WebSocket.OPEN) {
        send(msg);
      }
    }
  }, [send]);

  useEffect(() => {}, []);

  return (
    <WsConnectionContext.Provider value={{ state, lastMessage, error, connect, disconnect, send, joinChat }}>
      {children}
    </WsConnectionContext.Provider>
  );
};