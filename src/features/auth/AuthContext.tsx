'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseConfig } from '@/lib/supabase/config';
import type { PublicUser } from './types';
import { AuthModal, type AuthMode } from './components/AuthModal';

interface AuthContextValue {
  user: PublicUser | null;
  isAdmin: boolean;
  isPremium: boolean;
  loading: boolean;
  isSupabaseReady: boolean;
  openAuthModal: (mode?: AuthMode) => void;
  closeAuthModal: () => void;
  refreshUser: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(sbUser: SupabaseUser): PublicUser {
  const meta = sbUser.user_metadata ?? {};
  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    sbUser.email?.split('@')[0] ||
    'Member';

  const avatarUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null;

  return {
    id: sbUser.id,
    name: displayName,
    email: sbUser.email ?? '',
    avatarUrl,
    createdAt: sbUser.created_at,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isConfigured: isSupabaseReady } = getSupabaseConfig();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<AuthMode>('login');

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      setIsPremium(false);
      return;
    }
    let cancelled = false;
    fetch('/api/admin/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { isAdmin: false, isPremium: false }))
      .then((data: { isAdmin?: boolean; isPremium?: boolean }) => {
        if (!cancelled) {
          setIsAdmin(Boolean(data.isAdmin));
          setIsPremium(Boolean(data.isPremium || data.isAdmin));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAdmin(false);
          setIsPremium(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const refreshUser = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();

    if (supabase) {
      const { data } = await supabase.auth.getUser();
      setUser(data.user ? mapSupabaseUser(data.user) : null);
      setLoading(false);
      return;
    }

    // Local fallback when Supabase .env.local keys are not yet configured
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { user: PublicUser | null };
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? mapSupabaseUser(session.user) : null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshUser]);

  const openAuthModal = useCallback((mode: AuthMode = 'login') => {
    setModalMode(mode);
    setModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      await fetch('/api/auth/logout', { method: 'POST' });
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isPremium,
        loading,
        isSupabaseReady,
        openAuthModal,
        closeAuthModal,
        refreshUser,
        setUser,
        logout,
      }}
    >
      {children}
      <AuthModal
        isOpen={modalOpen}
        mode={modalMode}
        onModeChange={setModalMode}
        onClose={closeAuthModal}
        onSuccess={(authenticatedUser) => {
          setUser(authenticatedUser);
          setModalOpen(false);
        }}
      />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
