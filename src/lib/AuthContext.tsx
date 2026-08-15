import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserProfile, UserSkill, AuthState } from '../types/index.js';
import { supabase } from './supabase.js';

interface AuthContextType extends AuthState {
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string, fullName: string, username: string, phoneNumber?: string) => Promise<any>;
  loginWithGoogle: (email: string, fullName: string, googleUserId: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateProfileState: (profile: UserProfile, fullName?: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    profile: null,
    token: localStorage.getItem('veyra_token'),
    isAuthenticated: false,
    isLoading: true
  });

  const fetchMe = async (token: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.ok) {
        const data = await res.json();
        setState({
          user: data.user,
          profile: data.profile,
          token,
          isAuthenticated: true,
          isLoading: false
        });
      } else {
        localStorage.removeItem('veyra_token');
        setState({
          user: null,
          profile: null,
          token: null,
          isAuthenticated: false,
          isLoading: false
        });
      }
    } catch (err) {
      console.error('Failed to authenticate session:', err);
      setState({
        user: null,
        profile: null,
        token: null,
        isAuthenticated: false,
        isLoading: false
      });
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('veyra_token');
    if (savedToken) {
      fetchMe(savedToken);
    } else if (supabase) {
      let isProcessingGoogle = false;

      const handleGoogleUser = async (user: any) => {
        if (isProcessingGoogle || state.isAuthenticated) return;
        isProcessingGoogle = true;
        const email = user.email;
        const fullName = user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0];
        const googleUserId = user.id;
        try {
          await loginWithGoogle(email, fullName, googleUserId);
        } catch (e) {
          console.error('Supabase auto-sync failed:', e);
          setState((prev) => ({ ...prev, isLoading: false }));
        } finally {
          isProcessingGoogle = false;
        }
      };

      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (user && user.email) {
          await handleGoogleUser(user);
        } else {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      }).catch(() => {
        setState((prev) => ({ ...prev, isLoading: false }));
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user && session.user.email) {
          await handleGoogleUser(session.user);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });

    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Server returned invalid response (status ${res.status})`);
    }

    if (!res.ok) {
      throw new Error(data.error || data.message || `Login failed (status ${res.status})`);
    }

    localStorage.setItem('veyra_token', data.token);
    setState({
      user: data.user,
      profile: data.profile,
      token: data.token,
      isAuthenticated: true,
      isLoading: false
    });
  };

  const signup = async (email: string, pass: string, fullName: string, username: string, phoneNumber?: string) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass, fullName, username, phoneNumber })
    });

    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Server returned invalid response (status ${res.status})`);
    }

    if (!res.ok) {
      throw new Error(data.error || data.message || `Signup failed (status ${res.status})`);
    }

    localStorage.setItem('veyra_token', data.token);
    setState({
      user: data.user,
      profile: data.profile,
      token: data.token,
      isAuthenticated: true,
      isLoading: false
    });
    return data;
  };

  const loginWithGoogle = async (email: string, fullName: string, googleUserId: string) => {
    const res = await fetch('/api/auth/google-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName, googleUserId })
    });
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Server returned invalid response (status ${res.status})`);
    }

    if (!res.ok) {
      throw new Error(data.error || data.message || `Google authentication sync failed (status ${res.status})`);
    }

    localStorage.setItem('veyra_token', data.token);
    setState({
      user: data.user,
      profile: data.profile,
      token: data.token,
      isAuthenticated: true,
      isLoading: false
    });
  };

  const logout = async () => {
    localStorage.removeItem('veyra_token');
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore signout network errors
      }
    }
    setState({
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isLoading: false
    });
  };

  const refreshUser = async () => {
    if (state.token) {
      await fetchMe(state.token);
    }
  };

  const updateProfileState = (updatedProfile: UserProfile, updatedFullName?: string) => {
    setState((prev) => ({
      ...prev,
      profile: updatedProfile,
      user: prev.user && updatedFullName ? { ...prev.user, fullName: updatedFullName } : prev.user
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        signup,
        loginWithGoogle,
        logout,
        refreshUser,
        updateProfileState
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
