import { useEffect, useState } from 'react';

export interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  onClose?: () => void;
}

export function Toast({ message, type = 'success', duration = 3000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onClose?.(), 300);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const typeStyles = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500'
  };

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
  };

  return (
    <div
      className={`fixed bottom-4 right-4 ${typeStyles[type]} text-white px-6 py-4 rounded-lg shadow-lg flex items-center gap-3 transition-all duration-300 z-50 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
      style={{
        backgroundColor: type === 'success' ? 'var(--vert)' : type === 'error' ? 'var(--rouge)' : 'var(--bleu)',
        padding: '12px 18px',
        maxWidth: 'calc(100vw - 32px)'
      }}
    >
      <span className="text-xl font-bold">{icons[type]}</span>
      <span className="font-medium">{message}</span>
    </div>
  );
}

// Toast manager for multiple toasts
let toastId = 0;
const toasts: Map<number, { message: string; type: ToastProps['type'] }> = new Map();
const listeners: Set<(toasts: Map<number, { message: string; type: ToastProps['type'] }>) => void> = new Set();

export function showToast(message: string, type: ToastProps['type'] = 'success') {
  const id = toastId++;
  toasts.set(id, { message, type });
  listeners.forEach(listener => listener(new Map(toasts)));
  
  setTimeout(() => {
    toasts.delete(id);
    listeners.forEach(listener => listener(new Map(toasts)));
  }, 3000);
}

export function ToastContainer() {
  const [currentToasts, setCurrentToasts] = useState<Map<number, { message: string; type: ToastProps['type'] }>>(new Map());

  useEffect(() => {
    listeners.add(setCurrentToasts);
    return () => {
      listeners.delete(setCurrentToasts);
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 flex flex-col gap-2" style={{ zIndex: 1100 }}>
      {Array.from(currentToasts.entries()).map(([id, { message, type }]) => (
        <Toast
          key={id}
          message={message}
          type={type || 'success'}
          onClose={() => {
            toasts.delete(id);
            setCurrentToasts(new Map(toasts));
          }}
        />
      ))}
    </div>
  );
}
