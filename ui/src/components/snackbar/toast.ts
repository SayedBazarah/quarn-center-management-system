// ----------------------------------------------------------------------
// Lightweight, dependency-free toast API (drop-in for the Minimal `toast`).
// `toast.success()/error()/info()/warning()` push a message that the mounted
// <Snackbar /> host renders. Keeps the familiar call sites without sonner.
// ----------------------------------------------------------------------

export type ToastSeverity = 'success' | 'error' | 'info' | 'warning';

export type ToastMessage = {
  id: number;
  message: string;
  severity: ToastSeverity;
};

type Listener = (toast: ToastMessage) => void;

const listeners = new Set<Listener>();
let counter = 0;

function emit(message: string, severity: ToastSeverity) {
  counter += 1;
  const toastMessage: ToastMessage = { id: counter, message, severity };
  listeners.forEach((listener) => listener(toastMessage));
  return toastMessage.id;
}

export function subscribeToast(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const toast = {
  success: (message: string) => emit(message, 'success'),
  error: (message: string) => emit(message, 'error'),
  info: (message: string) => emit(message, 'info'),
  warning: (message: string) => emit(message, 'warning'),
};
