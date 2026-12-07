'use client';

import { useLenis } from 'lenis/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { useReducedMotion } from '@/lib/motion/use-reduced-motion';
import { NAV_ITEMS, type SectionId } from '@/lib/nav';
import { Disc } from './disc';
import styles from './disc-nav.module.scss';

// Degrees between labels
const STEP = 13;
const DESKTOP = '(width >= 64rem)';

const angleOf = (id: SectionId) => (NAV_ITEMS.findIndex((item) => item.id === id) - (NAV_ITEMS.length - 1) / 2) * STEP;

// Last section that has passed the middle of the screen; the end of the page always selects the last one
function sectionInView(): SectionId {
    const { innerHeight, scrollY } = window;
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4) return 'contacto';
    let current: SectionId = 'inicio';
    for (const { id } of NAV_ITEMS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= innerHeight * 0.45) current = id;
    }
    return current;
}

interface DiscNavProps {
    name: string;
    print: string[];
}

// Section index on the rim of a disc. Docked on the left from `lg` up; below, it slides in from the menu button
export function DiscNav({ name, print }: DiscNavProps) {
    const pathname = usePathname();
    const router = useRouter();
    const isHome = pathname === '/';
    const reduced = useReducedMotion();
    const [open, setOpen] = useState(false);
    const [inView, setInView] = useState<SectionId>('inicio');
    const [pointed, setPointed] = useState<SectionId | null>(null);
    const rootRef = useRef<HTMLElement>(null);
    const navRef = useRef<HTMLElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const active = isHome ? inView : 'proyectos';

    // Any route change closes the menu, including browser back/forward
    const [menuPath, setMenuPath] = useState(pathname);
    if (pathname !== menuPath) {
        setMenuPath(pathname);
        setOpen(false);
    }

    const lenis = useLenis();

    // On the home the disc opens in full view and docks as the page scrolls
    useEffect(() => {
        const update = () => {
            if (!isHome) return;
            setInView(sectionInView());
            const progress = gsap.utils.clamp(0, 1, window.scrollY / (window.innerHeight * 0.75));
            const eased = progress * progress * (3 - 2 * progress);
            navRef.current?.style.setProperty('--undocked', reduced ? '0' : String(1 - eased));
        };
        if (!isHome) navRef.current?.style.removeProperty('--undocked');
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, [isHome, reduced]);

    useEffect(() => {
        if (!open) return;
        lenis?.stop();
        navRef.current?.querySelector<HTMLElement>('a[aria-current], a')?.focus();

        // The menu covers the page: keep everything behind it out of Tab order and the a11y tree
        const covered = [...document.querySelectorAll<HTMLElement>('main, footer, [data-skip-link]')];
        covered.forEach((el) => (el.inert = true));

        const desktop = window.matchMedia(DESKTOP);
        const close = () => setOpen(false);
        desktop.addEventListener('change', close);

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                buttonRef.current?.focus();
            }
            if (e.key !== 'Tab') return;
            const tabbables = [...(rootRef.current?.querySelectorAll<HTMLElement>('a[href], button') ?? [])].filter(
                (el) => el.checkVisibility()
            );
            const edge = e.shiftKey ? tabbables[0] : tabbables[tabbables.length - 1];
            if (document.activeElement !== edge) return;
            e.preventDefault();
            (e.shiftKey ? tabbables[tabbables.length - 1] : tabbables[0]).focus();
        };
        window.addEventListener('keydown', onKey);

        return () => {
            lenis?.start();
            covered.forEach((el) => (el.inert = false));
            desktop.removeEventListener('change', close);
            window.removeEventListener('keydown', onKey);
        };
    }, [open, lenis]);

    // Arrows, Home and End walk the rim
    const onListKey = (e: React.KeyboardEvent<HTMLElement>) => {
        const links = [...e.currentTarget.querySelectorAll<HTMLElement>('a')];
        const index = links.indexOf(document.activeElement as HTMLElement);
        const target = { ArrowDown: index + 1, ArrowUp: index - 1, End: links.length - 1, Home: 0 }[e.key];
        if (index === -1 || target === undefined) return;
        e.preventDefault();
        links[(target + links.length) % links.length].focus();
    };

    // Closes the menu, then scrolls to the section (or routes home). <AnchorFocus> moves the focus
    const goTo = (e: React.MouseEvent, id: SectionId) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setOpen(false);
        setPointed(null);
        if (!isHome) {
            router.push(id === 'inicio' ? '/' : `/#${id}`);
            return;
        }
        lenis?.start();
        lenis?.scrollTo(id === 'inicio' ? 0 : `#${id}`, { immediate: reduced });
    };

    return (
        <header ref={rootRef} className={styles['disc-nav']} data-open={open}>
            <div className={styles['disc-nav__bar']} data-transition="bar">
                <Link href="/" className={styles['disc-nav__name']} onClick={() => setOpen(false)}>
                    {name}
                </Link>
                <button
                    ref={buttonRef}
                    type="button"
                    className={styles['disc-nav__toggle']}
                    aria-expanded={open}
                    aria-controls="menu-disco"
                    onClick={() => setOpen((v) => !v)}
                >
                    {open ? 'Cerrar' : 'Menú'}
                </button>
            </div>

            <div className={styles['disc-nav__backdrop']} aria-hidden="true" onClick={() => setOpen(false)} />

            <nav
                ref={navRef}
                id="menu-disco"
                className={styles['disc-nav__nav']}
                data-home={isHome}
                data-transition="disc"
                aria-label="Secciones"
            >
                <Disc beam={angleOf(pointed ?? active)} highlighted={pointed !== null} print={print} />
                <ol className={styles['disc-nav__list']} onKeyDown={onListKey} onPointerLeave={() => setPointed(null)}>
                    {NAV_ITEMS.map(({ id, label }) => (
                        <li
                            key={id}
                            className={styles['disc-nav__item']}
                            style={{ '--angle': `${angleOf(id)}deg` } as React.CSSProperties}
                        >
                            <a
                                href={isHome ? `#${id}` : `/#${id}`}
                                className={styles['disc-nav__link']}
                                aria-current={active === id ? 'location' : undefined}
                                onClick={(e) => goTo(e, id)}
                                onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(id)}
                                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setPointed(id)}
                                onBlur={() => setPointed(null)}
                            >
                                {label}
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>
        </header>
    );
}
