import { getProfile } from '@/lib/content';
import styles from './footer.module.scss';

export function Footer() {
    const { name } = getProfile();

    return (
        <footer>
            <div className={styles.footer__inner}>
                <span>
                    © {new Date().getFullYear()} {name}
                </span>
            </div>
        </footer>
    );
}
