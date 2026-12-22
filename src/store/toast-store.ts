import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
  description?: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (type: ToastType, message: string, description?: string) => void;
  dismiss: (id: number) => void;
}

let toastSeed = 0;

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  push: (type, message, description) => {
    const id = ++toastSeed;
    set((state) => ({ toasts: [...state.toasts.slice(-2), { id, type, message, description }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
    }, 2800);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}));

/** 命令式轻提示 */
export const toast = {
  success: (message: string, description?: string) =>
    useToastStore.getState().push('success', message, description),
  error: (message: string, description?: string) =>
    useToastStore.getState().push('error', message, description),
  info: (message: string, description?: string) =>
    useToastStore.getState().push('info', message, description),
};
