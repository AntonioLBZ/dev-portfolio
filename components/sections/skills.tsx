import { SectionHeader } from '@/components/ui/section-header';
import section from '@/components/ui/section.module.scss';
import { getSkills } from '@/lib/content';
import styles from './skills.module.scss';

export function Skills() {
    const skills = getSkills();
    const categories = [
        { title: 'Calidad', items: skills.quality },
        { title: 'Herramientas', items: skills.tools },
        { title: 'Backend y datos', items: skills.backend },
        { title: 'IA', items: skills.ai },
        { title: 'Otros lenguajes', items: skills.otherLanguages },
    ];

    return (
        <section id="stack" className={section.section}>
            <SectionHeader title="Stack" />

            <p className={styles.skills__main}>{skills.frontend.join(', ')}.</p>

            <dl className={styles.skills__list}>
                {categories.map((category) => (
                    <div key={category.title} className={styles.skills__row}>
                        <dt className={styles.skills__title}>{category.title}</dt>
                        <dd>{category.items.join(', ')}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
