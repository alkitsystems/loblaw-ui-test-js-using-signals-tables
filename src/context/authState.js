import { signal } from '@preact/signals-react';

export const isAuthenticated = signal(false);
export const usernameSignal = signal(localStorage.getItem('username') || '');
