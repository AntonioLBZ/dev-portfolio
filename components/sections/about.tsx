import { SectionHeader } from '@/components/ui/section-header';
import section from '@/components/ui/section.module.scss';
import { getProfile } from '@/lib/content';
import styles from './about.module.scss';

export function About() {
    const { about } = getProfile();

    return (
        <section id="sobre-mi" className={section.section}>
            <SectionHeader title="Sobre mí" />

            <div className={styles.about}>
                <p className={styles.about__lead}>
                    Me importa que lo que construyo lo pueda usar cualquiera, por eso la accesibilidad forma parte del
                    proceso desde el principio.
                </p>
                <p>{about}</p>
            </div>
        </section>
    );
}
