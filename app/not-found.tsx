import Link from 'next/link';
import styles from './not-found.module.scss';

export default function NotFound() {
    return (
        <section className={styles['not-found']}>
            <h1 className={styles['not-found__title']}>Esta página no existe</h1>
            <Link href="/" className={styles['not-found__link']}>
                Volver al inicio
            </Link>
        </section>
    );
}
