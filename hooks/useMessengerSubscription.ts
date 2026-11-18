import {
    MessengerMessageHandler,
    useMessengerWebSocket,
} from "@/context/WebSocketMessengerContext";
import { useEffect, useRef } from "react";


export const useMessengerSubscription = (handler: MessengerMessageHandler) => {
  const { subscribe } = useMessengerWebSocket();

  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    return subscribe((raw, parsed) => {
      handlerRef.current(raw, parsed);
    });
  }, [subscribe]);
};
