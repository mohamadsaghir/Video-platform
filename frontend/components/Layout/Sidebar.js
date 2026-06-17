import styles from './Sidebar.module.css';
import { Home, History, Bookmark, Settings, Send } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar({ isOpen, isMobile, onClose }) {
    const pathname = usePathname();

    const handleLinkClick = () => {
        if (isMobile) onClose();
    };

    return (
        <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
            <Link
                href="/"
                className={`${styles.navItem} ${pathname === '/' ? styles.active : ''}`}
                onClick={handleLinkClick}
            >
                <Home size={20} />
                <span>Home</span>
            </Link>

            <div className={styles.divider}></div>

            <Link
                href="/history"
                className={`${styles.navItem} ${pathname === '/history' ? styles.active : ''}`}
                onClick={handleLinkClick}
            >
                <History size={20} />
                <span>History</span>
            </Link>

            <Link
                href="/saved"
                className={`${styles.navItem} ${pathname === '/saved' ? styles.active : ''}`}
                onClick={handleLinkClick}
            >
                <Bookmark size={20} />
                <span>Saved</span>
            </Link>

            <Link
                href="/settings"
                className={`${styles.navItem} ${pathname === '/settings' ? styles.active : ''}`}
                onClick={handleLinkClick}
            >
                <Settings size={20} />
                <span>Settings</span>
            </Link>
        </aside>
    );
}

