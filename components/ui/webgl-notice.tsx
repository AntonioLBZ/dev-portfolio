'use client';

import { MAIN_ID } from '@/components/layout/skip-link';
import { dismissWebGLNotice, useWebGLNotice } from '@/lib/motion/webgl-notice';
import styles from './webgl-notice.module.scss';

export function WebGLNotice() {
    if (!useWebGLNotice()) return null;

    // The button disappears: focus moves to <main> so Tab continues from there
    const onClose = () => {
        document.getElementById(MAIN_ID)?.focus({ preventScroll: true });
        dismissWebGLNotice();
    };

    return (
        <aside className={styles['webgl-notice']} aria-label="Aviso sobre los efectos visuales">
            <p>
                Estás viendo la web sin el agua ni los reflejos. Para verlos, prueba a activar la aceleración por
                hardware en los ajustes de tu navegador.
            </p>
            <button type="button" className={styles['webgl-notice__close']} aria-label="Cerrar aviso" onClick={onClose}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                </svg>
            </button>
        </aside>
    );
}
