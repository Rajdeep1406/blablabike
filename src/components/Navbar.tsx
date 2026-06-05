"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bike, Search, PlusCircle, User, LogOut, Bell, Sun, Moon, Languages } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import NotificationsDropdown from './NotificationsDropdown';

const languages = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const [currentLang, setCurrentLang] = useState('en');
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const getCookie = (name: string) => {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      if (match) return match[2];
      return null;
    };
    const langCookie = getCookie('googtrans');
    if (langCookie) {
      const parts = langCookie.split('/');
      if (parts.length > 2) {
        setCurrentLang(parts[2]);
      }
    }
  }, []);

  const changeLanguage = (lang: string) => {
    setCurrentLang(lang);
    if (lang === 'en') {
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=." + window.location.hostname;
    } else {
      document.cookie = `googtrans=/en/${lang}; path=/;`;
      document.cookie = `googtrans=/en/${lang}; path=/; domain=.` + window.location.hostname;
    }
    window.location.reload();
  };


  useEffect(() => {
    setMounted(true);
    // Check local storage or match media
    const isDark = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
    setDark(isDark);
    if (isDark) document.documentElement.classList.add('dark');
  }, []);

  const toggleDarkMode = () => {
    document.documentElement.classList.toggle('dark');
    setDark(!dark);
    localStorage.setItem('theme', !dark ? 'dark' : 'light');
  };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []); // Only fetch once on mount, not on every pathname change

  // Fetch notifications and poll every 20s
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // 1 minute padding
    return () => clearInterval(interval);
  }, [user, fetchNotifications]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    window.location.href = '/';
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <nav className="fixed top-0 w-full z-50 glassmorphism border-b shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-[#00AFF5] text-white p-2 rounded-xl group-hover:scale-110 transition-transform shadow-lg shadow-[#00AFF5]/30">
              <Bike size={28} strokeWidth={3} />
            </div>
            <span className="notranslate text-2xl font-black text-gray-900 tracking-tight dark:text-white">
              BlaBla<span className="text-[#00AFF5]">Bike</span>
            </span>
          </Link>

            <div className="hidden md:flex items-center space-x-8">
              {(!user || user.role !== 'rider') && (
                <Link href="/search" className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-[#00AFF5] font-medium transition-colors">
                  <Search size={20} />
                  <span>Search a ride</span>
                </Link>
              )}
            
            {(!user || user.role === 'rider') && (
              <Link href="/publish" className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-[#00AFF5] font-medium transition-colors">
                <PlusCircle size={20} />
                <span>Publish a ride</span>
              </Link>
            )}

            {/* Language Selector container wrapper */}
            {mounted && (
              <div className="relative" ref={langRef}>
                <button
                  onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                  className="flex items-center gap-1 text-gray-700 dark:text-gray-300 font-medium cursor-pointer outline-none text-sm hover:text-[#00AFF5] transition-colors"
                >
                  <Languages size={18} className="text-gray-400" />
                  <span className="notranslate">{languages.find((l) => l.code === currentLang)?.label || 'English'}</span>
                </button>

                {langDropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 py-2 z-50 animate-fade-in max-h-60 overflow-y-auto">
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => {
                          changeLanguage(l.code);
                          setLangDropdownOpen(false);
                        }}
                        className={`notranslate w-full text-left px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                          currentLang === l.code
                            ? 'text-[#00AFF5] bg-blue-50/50 dark:bg-blue-900/20'
                            : 'text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                )}
                <div id="google_translate_element" style={{ display: 'none' }}></div>
              </div>
            )}


            {/* Dark Mode Toggle */}
            <button 
              onClick={toggleDarkMode} 
              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-300 transition-all outline-none"
              aria-label="Toggle Dark Mode"
            >
               {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {loading ? (
              <div className="w-20 h-10 animate-pulse bg-gray-200 rounded-full dark:bg-gray-800"></div>
            ) : user ? (
              <div className="flex items-center gap-4">
                {/* Bell Icon */}
                <div ref={bellRef} className="relative">
                  <button
                    onClick={() => setShowDropdown((v) => !v)}
                    className="relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell size={22} className="text-gray-600 dark:text-gray-300" />
                    {unreadCount > 0 && (
                      <span className="notranslate absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}

                  </button>
                  {showDropdown && (
                    <NotificationsDropdown
                      notifications={notifications}
                      onClose={() => setShowDropdown(false)}
                      onMarkRead={handleMarkRead}
                      onMarkAllRead={handleMarkAllRead}
                    />
                  )}
                </div>

                <Link href="/dashboard" className="flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium transition-all dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700">
                  <User size={18} />
                  <span className="notranslate">{user.name.split(' ')[0]}</span>
                </Link>

                <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors">
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link href="/login" className="text-gray-600 hover:text-gray-900 font-medium dark:text-gray-300 dark:hover:text-white transition-colors">
                  Log in
                </Link>
                <Link href="/signup" className="px-6 py-2.5 rounded-full bg-[#00AFF5] text-white font-semibold hover:bg-[#0096D6] hover:shadow-lg hover:shadow-[#00AFF5]/30 transition-all hover:scale-105 active:scale-95">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
