import { WebGLNotice } from '@/components/ui/webgl-notice';
import { getEmployers, getProfile, getProjects } from '@/lib/content';
import styles from './hero.module.scss';

const list = new Intl.ListFormat('es', { type: 'conjunction' });

export function Hero() {
    const { name, city } = getProfile();
    const { current } = getEmployers();
    // The portfolio itself isn't worth announcing here
    const projects = getProjects()
        .filter((p) => p.featured && p.slug !== 'dev-portfolio')
        .map((p) => p.title);

    return (
        <section id="inicio" className={styles.hero} aria-label="Presentación">
            <WebGLNotice />
            <div className={styles.hero__intro}>
                <h1 className={styles.hero__name}>{name}</h1>
                <p className={styles.hero__role}>
                    Desarrollo frontend en {city}.{current && ` Trabajo en ${current}`} y en mi tiempo libre he hecho{' '}
                    {list.format(projects)}.
                </p>
            </div>
        </section>
    );
}
