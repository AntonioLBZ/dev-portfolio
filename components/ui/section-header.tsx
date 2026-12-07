import styles from './section-header.module.scss';

export function SectionHeader({ title }: { title: string }) {
    return <h2 className={styles['section-header']}>{title}</h2>;
}
