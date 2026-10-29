import { useCallback, useState } from 'react';
import { ToastType } from './ToastNotification';

export interface ToastState {
  visible: boolean;
  message: string;
  type: ToastType;
  id?: number;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  const show = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ visible: true, message, type, id: Date.now() });
  }, []);

  const hide = useCallback(() => {
    setToast(null);
  }, []);

  const showIf = useCallback((message: string, type: ToastType = 'info') => {
    if (toast) {
      toast.visible = true;
      toast.message = message;
      toast.type = type;
      toast.id = Date.now();
    }
  }, [toast]);

  return { toast, show, hide, showIf };
}
