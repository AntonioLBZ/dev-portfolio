'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { playback } from '@/lib/motion/playback';
import { createShader } from '@/lib/motion/shader';
import { useReducedMotion } from '@/lib/motion/use-reduced-motion';
import { MAX_RIPPLES, RIPPLE_LIFE, WATER_FRAGMENT } from '@/lib/motion/water-shader';
import styles from './water.module.scss';

const INTERACTIVE = 'a, button, [role="button"]';
const IDLE_FRAME = 1 / 30;
const BUSY_FRAME = 1 / 62;
// Frame time (ms) above which the resolution starts to drop
const SLOW_FRAME = 34;

// Fixed water background: drifts with scroll, bends under the mouse and ripples on clicks on empty areas
export function Water() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const reduced = useReducedMotion();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const shader = createShader(canvas, WATER_FRAGMENT);
        if (!shader) {
            canvas.dataset.fallback = '';
            return;
        }

        const { gl, uniform } = shader;
        const pointer = { x: 0, y: 0, strength: 0 };
        const target = { x: 0, y: 0, active: false };
        const rippleData = new Float32Array(MAX_RIPPLES * 4);
        let ripples: { x: number; y: number; start: number }[] = [];
        let time = 40;
        let rate = 1;
        let quality = 0.75;
        let slow = 0;
        let sinceRender = 0;
        let lastScroll = window.scrollY;

        const render = () =>
            shader.draw(() => {
                const scale = shader.scale();
                rippleData.fill(0);
                ripples.forEach((r, i) =>
                    rippleData.set([r.x * scale, canvas.height - r.y * scale, r.start, 1], i * 4)
                );
                gl.uniform2f(uniform('uRes'), canvas.width, canvas.height);
                gl.uniform1f(uniform('uTime'), time);
                gl.uniform1f(uniform('uScroll'), reduced ? 0 : window.scrollY * scale);
                gl.uniform3f(
                    uniform('uPointer'),
                    pointer.x * scale,
                    canvas.height - pointer.y * scale,
                    pointer.strength
                );
                gl.uniform4fv(uniform('uRipples'), rippleData);
            });

        const resize = () => {
            shader.resize(quality);
            render();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(canvas);

        // A single still frame
        if (reduced) {
            return () => {
                observer.disconnect();
                shader.dispose();
            };
        }

        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            if (!target.active) Object.assign(pointer, { x: event.clientX, y: event.clientY });
            Object.assign(target, { active: true, x: event.clientX, y: event.clientY });
        };
        const onLeave = () => {
            target.active = false;
        };
        const onClick = (event: MouseEvent) => {
            if (!playback.get() || (event.target as Element).closest(INTERACTIVE)) return;
            ripples = [...ripples, { x: event.clientX, y: event.clientY, start: time }].slice(-MAX_RIPPLES);
        };
        const root = document.documentElement;
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('click', onClick);
        root.addEventListener('pointerleave', onLeave);

        const tick = (_time: number, deltaMs: number) => {
            const dt = Math.min(deltaMs / 1000, 0.1);
            rate += ((playback.get() ? 1 : 0) - rate) * (1 - Math.exp(-dt * 2.5));
            time += dt * rate;

            const follow = 1 - Math.exp(-dt * 6);
            pointer.x += (target.x - pointer.x) * follow;
            pointer.y += (target.y - pointer.y) * follow;
            pointer.strength += ((target.active ? 1 : 0) - pointer.strength) * follow;
            ripples = ripples.filter((r) => time - r.start < RIPPLE_LIFE);

            const scrolled = window.scrollY !== lastScroll;
            lastScroll = window.scrollY;
            sinceRender += dt;
            const frame = scrolled || ripples.length ? BUSY_FRAME : IDLE_FRAME;
            if (sinceRender < frame * 0.9) return;
            sinceRender = 0;
            render();

            slow = deltaMs > SLOW_FRAME ? slow + dt : Math.max(0, slow - dt * 0.5);
            if (slow > 1.2 && quality > 0.35) {
                quality *= 0.8;
                slow = 0;
                resize();
            }
        };
        gsap.ticker.add(tick);

        return () => {
            gsap.ticker.remove(tick);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('click', onClick);
            root.removeEventListener('pointerleave', onLeave);
            observer.disconnect();
            shader.dispose();
        };
    }, [reduced]);

    return <canvas ref={canvasRef} className={styles.water} aria-hidden="true" />;
}
