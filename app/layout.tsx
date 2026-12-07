import type { Metadata, Viewport } from 'next';
import 'lenis/dist/lenis.css';
import './globals.scss';
import '../components/layout/anchor-focus.scss';
import { encodeSans } from './fonts';
import { AnchorFocus } from '@/components/layout/anchor-focus';
import { DiscNav } from '@/components/layout/disc-nav';
import { Footer } from '@/components/layout/footer';
import { MAIN_ID, SkipLink } from '@/components/layout/skip-link';
import { SmoothScroll } from '@/components/motion/smooth-scroll';
import { Water } from '@/components/motion/water';
import { getProfile } from '@/lib/content';

const profile = getProfile();

export const metadata: Metadata = {
    title: {
        default: `${profile.name} — ${profile.title}`,
        template: `%s — ${profile.name}`,
    },
    description: profile.about,
};

export const viewport: Viewport = {
    themeColor: '#08202f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="es" className={encodeSans.variable}>
            <body>
                <SkipLink />
                <Water />
                <SmoothScroll>
                    <DiscNav name={profile.name} print={[profile.name, profile.title, profile.location]} />
                    <main id={MAIN_ID} tabIndex={-1}>
                        {children}
                    </main>
                    <Footer />
                    <AnchorFocus />
                </SmoothScroll>
            </body>
        </html>
    );
}
