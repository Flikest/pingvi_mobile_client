import { useCallback, useEffect, useRef } from 'react';

type PendingAck = {
  track: (key: string, onTimeout?: () => void) => void;
  ack: (key: string) => void;
  clear: () => void;
};

export const usePendingAck = (timeoutMs: number = 10000): PendingAck => {
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const track = useCallback((key: string, onTimeout?: () => void) => {
    const existing = timers.current.get(key);
    if (existing) clearTimeout(existing);
    const t = setTimeout(() => {
      timers.current.delete(key);
      onTimeout?.();
    }, timeoutMs);
    timers.current.set(key, t);
  }, [timeoutMs]);

  const ack = useCallback((key: string) => {
    const t = timers.current.get(key);
    if (t) clearTimeout(t);
    timers.current.delete(key);
  }, []);

  const clear = useCallback(() => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
  }, []);

  useEffect(() => () => clear(), [clear]);

  return { track, ack, clear };
};
