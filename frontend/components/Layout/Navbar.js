import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from './Navbar.module.css';
import { Search, Bell, Menu, User, Play, LogOut, Bookmark, Send } from 'lucide-react';
import Link from 'next/link';
import { getThumbnailUrl } from '@frontend/lib/video-utils';

export default function Navbar({ onMenuClick }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (searchParams) {
      setSearchQuery(searchParams.get('q') || '');
    }
  }, [searchParams]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length > 0) {
        setIsSearching(true);
        try {
          const res = await fetch(`/api/videos?search=${encodeURIComponent(searchQuery.trim())}`);
          if (res.ok) {
            const data = await res.json();
            let videos = [];
            if (data.success !== false && Array.isArray(data.data)) {
               videos = data.data;
            } else if (Array.isArray(data)) {
               videos = data;
            } else if (data.data) {
               videos = data.data;
            }
            
            // Client-side fallback filter
            const lowerQuery = searchQuery.trim().toLowerCase();
            const filtered = videos.filter(v => 
               v.title && v.title.toLowerCase().includes(lowerQuery)
            );
            
            setSearchResults(filtered);
          }
        } catch (error) {
          console.error('Live search error', error);
        } finally {
          setIsSearching(false);
          setShowDropdown(true);
        }
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const [session, setSession] = useState({ isLoggedIn: false, role: null, user: null });

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/session');
        if (res.ok) {
          const data = await res.json();
          setSession(data);
          if (data.isLoggedIn) {
            fetchUnreadCount();
          }
        }
      } catch (err) {
        console.error('Failed to check session');
      }
    };
    checkSession();
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch('/api/notifications/unread-count');
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.unreadCount);
      }
    } catch (err) {
      console.error('Failed to fetch unread count');
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Failed to fetch notifications');
    }
  };

  const toggleNotifications = () => {
    if (!showNotifications) {
      fetchNotifications();
      if (unreadCount > 0) {
        markNotificationsRead();
      }
    }
    setShowNotifications(!showNotifications);
  };

  const markNotificationsRead = async () => {
    try {
      const res = await fetch('/api/notifications/mark-read', { method: 'POST' });
      if (res.ok) {
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Failed to mark notifications read');
    }
  };

  const clearNotifications = async () => {
    try {
      const res = await fetch('/api/notifications/clear', { 
        method: 'POST',
        credentials: 'include'
      });
      if (res.ok) {
        setNotifications([]);
        setUnreadCount(0);
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(`Failed to clear notifications: ${res.status} ${errorData.error || ''}`);
      }
    } catch (err) {
      console.error('Failed to clear notifications');
      alert('Error connecting to the server');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    } catch (err) {
      console.error('Logout failed');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <nav className={`${styles.navbar} glass`}>
      <div className={styles.leftSection}>
        <button className={styles.iconButton} onClick={onMenuClick}>
          <Menu size={20} />
        </button>
        <div className={styles.logo}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className={styles.logoIcon} xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L4 22H20L12 2Z" fill="url(#roadGradient)" opacity="0.2" />
            <path d="M12 2L4 22" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 2L20 22" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 7V17" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
            <defs>
              <linearGradient id="roadGradient" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--primary)" />
                <stop offset="1" stopColor="var(--secondary)" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-gradient" style={{ letterSpacing: '-0.5px' }}>Dammam Road</span>
        </div>
      </div>

      <form onSubmit={handleSearch} className={styles.searchContainer} style={{ position: 'relative' }}>
        <input
          type="text"
          placeholder="Search videos..."
          className={styles.searchInput}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => { if(searchQuery.trim()) setShowDropdown(true); }}
          onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
        />
        <button type="submit" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
          <Search size={18} className={styles.searchIcon} />
        </button>

        {showDropdown && searchQuery.trim().length > 0 && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0,
            background: 'var(--surface-1)', border: '1px solid var(--border)',
            borderRadius: '12px', overflow: 'hidden', zIndex: 1000,
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)', backdropFilter: 'blur(20px)'
          }}>
            {isSearching ? (
               <div style={{ padding: '16px', color: 'var(--text-secondary)', textAlign: 'center', fontSize: '14px' }}>Searching...</div>
            ) : searchResults.length > 0 ? (
               <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                 {searchResults.map(video => (
                   <Link key={video.id} href={`/watch/${video.id}`} style={{
                     display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
                     textDecoration: 'none', color: 'var(--foreground)', borderBottom: '1px solid rgba(255,255,255,0.05)'
                   }}
                   onClick={() => setShowDropdown(false)}>
                     <img src={getThumbnailUrl(video.thumbnail)} alt={video.title} style={{ width: '80px', height: '45px', objectFit: 'cover', borderRadius: '4px' }} />
                     <div style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '14px', fontWeight: '500' }}>
                       {video.title}
                     </div>
                   </Link>
                 ))}
               </div>
            ) : (
               <div style={{ padding: '16px', color: 'var(--text-secondary)', textAlign: 'center', fontSize: '14px' }}>No videos found</div>
            )}
          </div>
        )}
      </form>

      <div className={styles.actions}>
        {!session.isLoggedIn ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link href="/login" className={styles.signInButton}>
              Sign In
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link href="/saved" className={styles.iconButton} title="Saved Videos">
              <Bookmark size={20} />
            </Link>
            <div style={{ position: 'relative' }}>
              <button className={styles.iconButton} title="Notifications" onClick={toggleNotifications}>
                <Bell size={20} />
                {unreadCount > 0 && <span className={styles.notificationDot}>{unreadCount}</span>}
              </button>
              
              {showNotifications && (
                <div className={`${styles.notificationsDropdown} glass`}>
                  <div className={styles.dropdownHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0 }}>Notifications</h3>
                    {notifications.length > 0 && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); clearNotifications(); }}
                        style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  <div className={styles.notificationsList}>
                    {notifications.length === 0 ? (
                      <div className={styles.emptyNotifications}>No new notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={styles.notificationItem}>
                          <div className={styles.notificationTitle}>{n.title}</div>
                          <div className={styles.notificationMessage}>{n.message}</div>
                          <div className={styles.notificationTime}>
                            {new Date(n.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>
                {session.user?.name || session.user?.username}
              </span>
              <button onClick={() => router.push('/settings')} className={styles.userAvatar} title="Settings">
                {session.user?.name?.[0]?.toUpperCase() || session.user?.username?.[0]?.toUpperCase() || 'A'}
              </button>
            </div>
            <button onClick={handleLogout} className={styles.logoutButton} title="Logout">
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

