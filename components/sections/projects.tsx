import Link from 'next/link';
import { ViewTransition } from 'react';
import { ProjectCover } from '@/components/ui/project-cover';
import { SectionHeader } from '@/components/ui/section-header';
import section from '@/components/ui/section.module.scss';
import { getProjects } from '@/lib/content';
import styles from './projects.module.scss';

export function Projects() {
    const projects = getProjects().filter((p) => p.featured);

    return (
        <section id="proyectos" className={section.section}>
            <SectionHeader title="Proyectos" />

            <div className={styles.projects}>
                {projects.map((project) => (
                    <article key={project.slug} id={`proyecto-${project.slug}`} className={styles.projects__item}>
                        <Link
                            href={`/projects/${project.slug}`}
                            className={styles.projects__link}
                            style={{ '--project-accent': project.accent } as React.CSSProperties}
                            aria-labelledby={`project-${project.slug}-title`}
                            aria-describedby={`project-${project.slug}-summary`}
                        >
                            <div className={styles.projects__case}>
                                <div className={styles.projects__tray} aria-hidden="true">
                                    <span className={styles.projects__disc} />
                                </div>
                                <div className={styles.projects__lid}>
                                    <ViewTransition name={`project-cover-${project.slug}`} share="morph" default="none">
                                        <ProjectCover project={project} className={styles.projects__cover} />
                                    </ViewTransition>
                                </div>
                            </div>
                            <div className={styles.projects__notes}>
                                <h3 id={`project-${project.slug}-title`} className={styles.projects__title}>
                                    {project.title}
                                </h3>
                                <p id={`project-${project.slug}-summary`}>{project.summary}</p>
                                <p className={styles.projects__stack}>{project.stack.slice(0, 5).join(', ')}</p>
                            </div>
                        </Link>
                    </article>
                ))}
            </div>
        </section>
    );
}
