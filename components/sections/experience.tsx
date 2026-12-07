import { SectionHeader } from '@/components/ui/section-header';
import section from '@/components/ui/section.module.scss';
import { formatDate, formatDuration, getExperience, monthsBetween } from '@/lib/content';
import styles from './experience.module.scss';

// Timeline, newest first. Each stretch of the line is as long as the time spent in that role
export function Experience() {
    const groups = getExperience();

    return (
        <section id="experiencia" className={section.section}>
            <SectionHeader title="Experiencia" />

            <ol className={styles.experience}>
                {groups.map((group) => (
                    <li key={group.company} className={styles.experience__group}>
                        <header className={styles.experience__company}>
                            <h3 className={styles.experience__name}>{group.company}</h3>
                            <p className={styles.experience__location}>{group.location}</p>
                        </header>
                        <ol>
                            {group.roles.map((role) => {
                                const current = role.endDate === 'Actual';
                                const months = monthsBetween(role.startDate, role.endDate);

                                return (
                                    <li
                                        key={`${role.position}-${role.startDate}`}
                                        className={styles.experience__role}
                                        data-current={current}
                                        style={{ '--months': months } as React.CSSProperties}
                                    >
                                        <p className={styles.experience__dates}>
                                            {current
                                                ? `Desde ${formatDate(role.startDate)}`
                                                : `${formatDate(role.startDate)} a ${formatDate(role.endDate)}`}
                                            {/* The current one would go stale between builds */}
                                            {!current && (
                                                <span className={styles.experience__duration}>
                                                    {formatDuration(months)}
                                                </span>
                                            )}
                                        </p>
                                        <div className={styles.experience__body}>
                                            <h4 className={styles.experience__position}>{role.position}</h4>
                                            {role.description && <p>{role.description}</p>}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </li>
                ))}
            </ol>
        </section>
    );
}
