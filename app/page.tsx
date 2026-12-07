import { ViewTransition } from 'react';
import { About } from '@/components/sections/about';
import { Contact } from '@/components/sections/contact';
import { Education } from '@/components/sections/education';
import { Experience } from '@/components/sections/experience';
import { Hero } from '@/components/sections/hero';
import { Projects } from '@/components/sections/projects';
import { Skills } from '@/components/sections/skills';

// Same order as NAV_ITEMS
export default function Home() {
    return (
        <ViewTransition enter="page" exit="page" default="none">
            <div>
                <Hero />
                <Projects />
                <Experience />
                <Skills />
                <Education />
                <About />
                <Contact />
            </div>
        </ViewTransition>
    );
}
