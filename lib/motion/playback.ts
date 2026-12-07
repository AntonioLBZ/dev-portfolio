import { useSyncExternalStore } from 'react';

// Whether the disc spins and the water moves; toggled from the hub of the disc
let playing = true;
const listeners = new Set<() => void>();

export const playback = {
    get: () => playing,
    toggle() {
        playing = !playing;
        listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    },
};

export function usePlaying() {
    return useSyncExternalStore(playback.subscribe, playback.get, () => true);
}
