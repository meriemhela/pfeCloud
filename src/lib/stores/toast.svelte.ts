export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
	id: string;
	message: string;
	type: ToastType;
}

// Svelte 5 runes-based store (module-level reactive state)
export const toasts = $state<Toast[]>([]);

export function addToast(message: string, type: ToastType = 'info', durationMs = 4000): void {
	const id = crypto.randomUUID();
	toasts.push({ id, message, type });
	setTimeout(() => removeToast(id), durationMs);
}

export function removeToast(id: string): void {
	const idx = toasts.findIndex((t) => t.id === id);
	if (idx > -1) toasts.splice(idx, 1);
}
