import { useSyncExternalStore } from 'react';

const KEY = 'webgl-notice-dismissed';
const listeners = new Set<() => void>();
let visible: boolean | undefined;

function wasDismissed() {
    try {
        return localStorage.getItem(KEY) !== null;
    } catch {
        return false;
    }
}

function hasWebGL2() {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
}

// Checked once per page load
function isVisible() {
    visible ??= !wasDismissed() && !hasWebGL2();
    return visible;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function dismissWebGLNotice() {
    visible = false;
    try {
        localStorage.setItem(KEY, '1');
    } catch {
        // Storage blocked: it stays closed until the next load
    }
    listeners.forEach((listener) => listener());
}

// True when the water and the glass disc can't be drawn and the visitor hasn't closed the notice
export function useWebGLNotice() {
    return useSyncExternalStore(subscribe, isVisible, () => false);
}
