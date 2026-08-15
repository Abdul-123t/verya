import React, { useState } from 'react';
import { VeyraLogo } from './VeyraLogo.js';
import { useAuth } from '../lib/AuthContext.js';
import { NotificationDropdown } from './NotificationDropdown.js';
import { Menu, X, User as UserIcon, Settings, LogOut, LayoutDashboard, Compass } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  openAuthModal: (mode: 'login' | 'signup') => void;
  onNavigateNotification?: (notification: any) => void;
  onViewUserProfile?: (username: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  openAuthModal,
  onNavigateNotification,
  onViewUserProfile
}) => {
  const { isAuthenticated, user, profile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const navLinks = [
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'discover', label: 'Projects' },
    { id: 'about', label: 'About' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-black/90 backdrop-blur-md border-b border-zinc-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <button
          onClick={() => {
            setActiveTab('landing');
            setMobileMenuOpen(false);
          }}
          aria-label="Veyra Home"
          className="flex items-center gap-2 text-white hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg p-1"
        >
          <VeyraLogo size="md" theme="dark" />
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => setActiveTab(link.id)}
              className={`text-sm font-medium transition-colors ${
                activeTab === link.id ? 'text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Right CTA / Auth Controls */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              {onNavigateNotification && (
                <NotificationDropdown onNavigateNotification={onNavigateNotification} />
              )}
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-label="User profile menu"
                  className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                <img
                  src={profile?.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`}
                  alt={user.fullName}
                  className="w-7 h-7 rounded-full bg-zinc-800 object-cover"
                />
                <span className="text-sm font-medium text-zinc-200">{user.fullName}</span>
              </button>

              {userDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl py-1 z-50 text-sm text-zinc-300"
                  onMouseLeave={() => setUserDropdownOpen(false)}
                >
                  <div className="px-4 py-3 border-b border-zinc-800">
                    <p className="font-semibold text-white truncate">{user.fullName}</p>
                    <p className="text-xs text-zinc-500 truncate">@{user.username}</p>
                  </div>

                  <button
                    onClick={() => {
                      setActiveTab('dashboard');
                      setUserDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center gap-2.5 text-zinc-300 hover:text-white"
                  >
                    <LayoutDashboard size={16} />
                    <span>Dashboard</span>
                  </button>

                  {user.username && onViewUserProfile && (
                    <button
                      onClick={() => {
                        onViewUserProfile(user.username);
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center gap-2.5 text-zinc-300 hover:text-white"
                    >
                      <UserIcon size={16} />
                      <span>View Public Profile</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setUserDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center gap-2.5 text-zinc-300 hover:text-white"
                  >
                    <Settings size={16} />
                    <span>Edit Profile Settings</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('settings');
                      setUserDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center gap-2.5 text-zinc-300 hover:text-white"
                  >
                    <Settings size={16} />
                    <span>Settings</span>
                  </button>

                  <div className="border-t border-zinc-800 my-1"></div>

                  <button
                    onClick={() => {
                      logout();
                      setUserDropdownOpen(false);
                      setActiveTab('landing');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center gap-2.5 text-red-400 hover:text-red-300"
                  >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
            </>
          ) : (
            <>
              <button
                onClick={() => openAuthModal('login')}
                className="text-sm font-medium text-zinc-300 hover:text-white px-3 py-2 transition-colors"
              >
                Sign In
              </button>

              <button
                onClick={() => openAuthModal('signup')}
                className="text-sm font-semibold bg-white text-black px-4 py-2 rounded-lg hover:bg-zinc-200 transition-all shadow-sm"
              >
                Start Building
              </button>
            </>
          )}
        </div>

        {/* Mobile Header Controls */}
        <div className="md:hidden flex items-center gap-2">
          {isAuthenticated && user && onNavigateNotification && (
            <NotificationDropdown onNavigateNotification={onNavigateNotification} />
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="p-2 rounded-lg text-zinc-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-zinc-950 border-b border-zinc-800 px-4 pt-3 pb-6 space-y-3">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => {
                setActiveTab(link.id);
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left text-base font-medium py-2 ${
                activeTab === link.id ? 'text-white' : 'text-zinc-400'
              }`}
            >
              {link.label}
            </button>
          ))}

          <div className="pt-4 border-t border-zinc-800 flex flex-col gap-3">
            {isAuthenticated && user ? (
              <>
                <button
                  onClick={() => {
                    setActiveTab('dashboard');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left font-medium text-white py-2 flex items-center gap-2"
                >
                  <LayoutDashboard size={18} />
                  <span>Dashboard</span>
                </button>
                {user.username && onViewUserProfile && (
                  <button
                    onClick={() => {
                      onViewUserProfile(user.username);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left font-medium text-white py-2 flex items-center gap-2"
                  >
                    <UserIcon size={18} />
                    <span>View Public Profile</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setActiveTab('profile');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left font-medium text-white py-2 flex items-center gap-2"
                >
                  <Settings size={18} />
                  <span>Profile Settings</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('settings');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left font-medium text-white py-2 flex items-center gap-2"
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    setActiveTab('landing');
                  }}
                  className="w-full text-left font-medium text-red-400 py-2 flex items-center gap-2"
                >
                  <LogOut size={18} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    openAuthModal('login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-2.5 rounded-lg border border-zinc-800 text-white font-medium"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    openAuthModal('signup');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-2.5 rounded-lg bg-white text-black font-semibold"
                >
                  Start Building
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
