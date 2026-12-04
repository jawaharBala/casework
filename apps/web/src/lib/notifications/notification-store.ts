import type { Notifier } from '../api';

export type Severity = 'success' | 'error' | 'info';

export interface Notification {
  id: number;
  message: string;
  severity: Severity;
}

export interface NotificationStore extends Notifier {
  current: () => Notification | null;
  dismiss: (id: number) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createNotificationStore(): NotificationStore {
  let queue: Notification[] = [];
  let nextId = 1;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  return {
    notify(message, severity) {
      queue = [...queue, { id: nextId++, message, severity }];
      emit();
    },
    current: () => queue[0] ?? null,
    dismiss(id) {
      queue = queue.filter((entry) => entry.id !== id);
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
