'use client';

import { Fragment, useEffect, useRef } from 'react';
import { DISC_FRAGMENT } from '@/lib/motion/disc-shader';
import { gsap } from '@/lib/motion/gsap';
import { playback, usePlaying } from '@/lib/motion/playback';
import { createShader } from '@/lib/motion/shader';
import { useReducedMotion } from '@/lib/motion/use-reduced-motion';
import styles from './disc.module.scss';

// Radians per second
const SPIN = 0.42;
// Seconds between shader frames: the surface doesn't need the full rate of a 144 or 240 Hz screen
const FRAME = 1 / 62;

interface DiscProps {
    // Degrees, clockwise from 3 o'clock: where the light points
    beam: number;
    highlighted: boolean;
    // Printed around the hub
    print: string[];
}

export function Disc({ beam, highlighted, print }: DiscProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const printRef = useRef<SVGSVGElement>(null);
    const input = useRef({ beam, highlighted });
    const playing = usePlaying();
    const reduced = useReducedMotion();

    useEffect(() => {
        input.current = { beam, highlighted };
    }, [beam, highlighted]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const shader = createShader(canvas, DISC_FRAGMENT);
        if (!shader) canvas.dataset.fallback = '';

        const pointer = { x: 0, y: 0, strength: 0 };
        const target = { x: 0, y: 0, active: false };
        let time = 10;
        let spin = 0;
        let rate = reduced ? 0 : 1;
        let glow = 0;
        // Starts away from the first section, so the light sweeps in on load
        let angle = reduced ? input.current.beam : input.current.beam - 150;
        let lastScroll = window.scrollY;
        let sinceRender = 0;

        const render = () =>
            shader?.draw(() => {
                const { gl, uniform } = shader;
                gl.uniform1f(uniform('uRes'), canvas.width);
                gl.uniform1f(uniform('uTime'), time);
                gl.uniform1f(uniform('uSpin'), -spin);
                gl.uniform1f(uniform('uBeam'), (-angle * Math.PI) / 180);
                gl.uniform1f(uniform('uGlow'), glow);
                gl.uniform3f(uniform('uPointer'), pointer.x, pointer.y, pointer.strength);
            });

        const observer = new ResizeObserver(() => {
            shader?.resize();
            render();
        });
        observer.observe(canvas);

        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            const rect = canvas.getBoundingClientRect();
            target.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            target.y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
            target.active = Math.hypot(target.x, target.y) < 1;
        };
        if (!reduced) window.addEventListener('pointermove', onMove, { passive: true });

        const tick = (_time: number, deltaMs: number) => {
            // Closed mobile menu
            if (!canvas.checkVisibility({ visibilityProperty: true })) return;
            const dt = Math.min(deltaMs / 1000, 0.1);
            const ease = (speed: number) => 1 - Math.exp(-dt * speed);

            if (reduced) {
                if (angle === input.current.beam) return;
                angle = input.current.beam;
                render();
                return;
            }

            const speed = dt > 0 ? (window.scrollY - lastScroll) / dt : 0;
            lastScroll = window.scrollY;
            // Scrolling pushes the disc, backwards too
            const push = playback.get() ? gsap.utils.clamp(-5, 5, speed / 400) : 0;
            rate += ((playback.get() ? 1 : 0) + push - rate) * ease(2.5);
            spin += dt * SPIN * rate;
            time += dt * Math.min(Math.abs(rate), 2);
            glow += ((input.current.highlighted ? 1 : 0) - glow) * ease(6);
            angle += (input.current.beam - angle) * ease(5);
            pointer.x += (target.x - pointer.x) * ease(8);
            pointer.y += (target.y - pointer.y) * ease(8);
            pointer.strength += ((target.active && playback.get() ? 1 : 0) - pointer.strength) * ease(4);

            if (printRef.current) printRef.current.style.transform = `rotate(${spin}rad)`;
            sinceRender += dt;
            if (sinceRender < FRAME * 0.9) return;
            sinceRender = 0;
            render();
        };
        gsap.ticker.add(tick);

        return () => {
            gsap.ticker.remove(tick);
            window.removeEventListener('pointermove', onMove);
            observer.disconnect();
            shader?.dispose();
        };
    }, [reduced]);

    return (
        <div className={styles.disc}>
            <canvas
                ref={canvasRef}
                className={styles.disc__surface}
                style={{ '--beam': `${beam}deg` } as React.CSSProperties}
                aria-hidden="true"
            />
            <svg ref={printRef} className={styles.disc__print} viewBox="-100 -100 200 200" aria-hidden="true">
                {/* Two laps: with one, rounding can push the last separator past the end and it isn't drawn */}
                <path
                    id="disc-print"
                    d="M0-45.5a45.5 45.5 0 0 1 0 91a45.5 45.5 0 0 1 0-91a45.5 45.5 0 0 1 0 91a45.5 45.5 0 0 1 0-91"
                    fill="none"
                />
                <text>
                    <textPath xmlSpace="preserve" href="#disc-print" textLength="285.8">
                        {[...print, ...print].map((text, i) => (
                            <Fragment key={i}>
                                {text}
                                <tspan className={styles.disc__separator}>{'  •  '}</tspan>
                            </Fragment>
                        ))}
                    </textPath>
                </text>
            </svg>
            <button type="button" className={styles.disc__hub} onClick={playback.toggle}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={playing ? 'M8 6v12M16 6v12' : 'M8.5 5.5v13l10-6.5z'} />
                </svg>
                <span className={styles.disc__label}>{playing ? 'Parar el disco' : 'Girar el disco'}</span>
            </button>
        </div>
    );
}
