import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './lib/AuthContext.js';
import { Navbar } from './components/Navbar.js';
import { Footer } from './components/Footer.js';
import { AuthModal } from './components/AuthModal.js';
import { LandingPage } from './pages/LandingPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ProfilePage } from './pages/ProfilePage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { DiscoverPage } from './pages/DiscoverPage.js';
import { HowItWorksPage } from './pages/HowItWorksPage.js';
import { AboutPage } from './pages/AboutPage.js';
import { PublicProfilePage } from './pages/PublicProfilePage.js';
import { WorkspacePage } from './pages/WorkspacePage.js';
import { FounderConsolePage } from './pages/FounderConsolePage.js';
import { ProjectDetailModal } from './components/ProjectDetailModal.js';

import { VerifyEmailPage } from './pages/VerifyEmailPage.js';
import { ResetPasswordPage } from './pages/ResetPasswordPage.js';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, isLoading, token } = useAuth();
  const [activeTab, setActiveTab] = useState('landing');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [publicProfileUsername, setPublicProfileUsername] = useState<string | null>(null);
  const [workspaceProjectId, setWorkspaceProjectId] = useState<string | null>(null);
  const [notificationModalProjectId, setNotificationModalProjectId] = useState<string | null>(null);
  const [dashboardInitialProjectId, setDashboardInitialProjectId] = useState<string | null>(null);

  // Check initial URL path for /admin, /verify-email, /reset-password, /u/:username, or /project/:id/workspace
  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/admin') {
      setActiveTab('admin');
    } else if (path.startsWith('/verify-email')) {
      setActiveTab('verify-email');
    } else if (path.startsWith('/reset-password')) {
      setActiveTab('reset-password');
    } else if (path.startsWith('/u/')) {
      const username = path.replace('/u/', '').trim();
      if (username) {
        setPublicProfileUsername(username);
        setActiveTab('public-profile');
      }
    } else if (path.startsWith('/project/') && path.endsWith('/workspace')) {
      const parts = path.split('/');
      const projId = parts[2];
      if (projId) {
        setWorkspaceProjectId(projId);
        setActiveTab('workspace');
      }
    }
  }, []);

  // Automatically transition to dashboard when authenticated on landing page (e.g. after Google OAuth return)
  useEffect(() => {
    if (isAuthenticated && activeTab === 'landing') {
      setActiveTab('dashboard');
    }
  }, [isAuthenticated, activeTab]);

  const handleOpenWorkspace = (projectId: string) => {
    if (!projectId) return;
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    setWorkspaceProjectId(projectId);
    setActiveTab('workspace');
    window.history.pushState({}, '', `/project/${projectId}/workspace`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewUserProfile = (username: string) => {
    if (!username) return;
    setPublicProfileUsername(username);
    setActiveTab('public-profile');
    window.history.pushState({}, '', `/u/${username}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleTabChange = (tab: string) => {
    // Protected tabs check
    if (['dashboard', 'profile', 'settings', 'workspace'].includes(tab) && !isAuthenticated) {
      openAuthModal('login');
      return;
    }
    setActiveTab(tab);
    if (tab !== 'public-profile' && window.location.pathname.startsWith('/u/')) {
      window.history.pushState({}, '', '/');
    } else if (tab !== 'workspace' && window.location.pathname.includes('/workspace')) {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateNotification = (notification: any) => {
    if (notification.type === 'application_received') {
      if (notification.projectId) {
        setDashboardInitialProjectId(notification.projectId);
      }
      handleTabChange('dashboard');
    } else if (notification.type === 'application_accepted' && notification.projectId) {
      setNotificationModalProjectId(notification.projectId);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-mono text-zinc-400">Initializing Veyra Platform...</p>
        </div>
      </div>
    );
  }

  if (activeTab === 'admin') {
    return (
      <FounderConsolePage
        token={token}
        onReturnHome={() => {
          setActiveTab('landing');
          window.history.pushState({}, '', '/');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans selection:bg-white selection:text-black">
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        openAuthModal={openAuthModal}
        onNavigateNotification={handleNavigateNotification}
        onViewUserProfile={handleViewUserProfile}
      />

      <main className="flex-1">
        {activeTab === 'landing' && (
          <LandingPage
            onStartBuilding={() => {
              if (isAuthenticated) {
                setActiveTab('dashboard');
              } else {
                openAuthModal('signup');
              }
            }}
            onExploreProjects={() => handleTabChange('discover')}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardPage
            setActiveTab={handleTabChange}
            onViewUserProfile={handleViewUserProfile}
            onOpenWorkspace={handleOpenWorkspace}
            initialOpenProjectId={dashboardInitialProjectId}
            onClearInitialOpenProjectId={() => setDashboardInitialProjectId(null)}
          />
        )}
        {activeTab === 'profile' && <ProfilePage />}
        {activeTab === 'settings' && <SettingsPage />}
        {activeTab === 'discover' && (
          <DiscoverPage
            onStartBuilding={() => {
              if (isAuthenticated) {
                setActiveTab('dashboard');
              } else {
                openAuthModal('signup');
              }
            }}
            onNavigateDashboard={() => handleTabChange('dashboard')}
            onViewUserProfile={handleViewUserProfile}
          />
        )}
        {activeTab === 'how-it-works' && (
          <HowItWorksPage
            onStartBuilding={() => {
              if (isAuthenticated) {
                setActiveTab('dashboard');
              } else {
                openAuthModal('signup');
              }
            }}
          />
        )}
        {activeTab === 'about' && <AboutPage />}

        {activeTab === 'verify-email' && (
          <VerifyEmailPage
            onContinue={() => {
              setActiveTab('landing');
              window.history.pushState({}, '', '/');
            }}
          />
        )}

        {activeTab === 'reset-password' && (
          <ResetPasswordPage
            onComplete={() => {
              setActiveTab('landing');
              window.history.pushState({}, '', '/');
              openAuthModal('login');
            }}
          />
        )}

        {activeTab === 'workspace' && workspaceProjectId && (
          <WorkspacePage
            projectId={workspaceProjectId}
            onNavigateBack={() => handleTabChange('dashboard')}
            onViewUserProfile={handleViewUserProfile}
            onOpenAuth={() => openAuthModal('login')}
            onViewPublicProject={(projId) => setNotificationModalProjectId(projId)}
          />
        )}

        {activeTab === 'public-profile' && publicProfileUsername && (
          <PublicProfilePage
            username={publicProfileUsername}
            onBack={() => handleTabChange('discover')}
            onNavigateProfile={() => handleTabChange('profile')}
            onSelectProject={(projectId) => setNotificationModalProjectId(projectId)}
          />
        )}
      </main>

      <Footer setActiveTab={handleTabChange} />

      <ProjectDetailModal
        isOpen={!!notificationModalProjectId}
        onClose={() => setNotificationModalProjectId(null)}
        projectId={notificationModalProjectId}
        isAuthenticated={isAuthenticated}
        onOpenAuth={() => openAuthModal('login')}
        onNavigateDashboard={() => handleTabChange('dashboard')}
        onViewUserProfile={handleViewUserProfile}
        onOpenWorkspace={handleOpenWorkspace}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authModalMode}
        onSuccess={() => {
          if (activeTab === 'landing') {
            setActiveTab('dashboard');
          }
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
