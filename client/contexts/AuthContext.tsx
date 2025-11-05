import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name?: string;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (name: string, email: string, phone: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginWithOAuth: (provider: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function safeReadJson(response: Response) {
    try {
      return await response.json();
    } catch (e) {
      try {
        const text = await response.clone().text();
        return text ? JSON.parse(text) : null;
      } catch (e2) {
        return null;
      }
    }
  }

  const checkAuth = async () => {
    try {
      setIsLoading(true);
      const resp = await fetch(new URL('/api/auth/me', window.location.origin).toString(), { credentials: 'include' });
      if (resp.ok) {
        const body = (await safeReadJson(resp)) || {};
        setUser(body.user || null);
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const loginWithPassword = async (email: string, password: string) => {
    try {
      const resp = await fetch(new URL('/api/auth/login', window.location.origin).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      });
      if (!resp.ok) {
        const b = (await safeReadJson(resp)) || {};
        return { ok: false, error: b.message || 'Login failed' };
      }
      const body = (await safeReadJson(resp)) || {};
      setUser(body.user || null);
      return { ok: true };
    } catch (err: any) {
      console.error('Login failed:', err);
      return { ok: false, error: err?.message || 'Login failed' };
    }
  };

  const register = async (name: string, email: string, phone: string, password: string) => {
    try {
      const resp = await fetch(new URL('/api/auth/register', window.location.origin).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, phone, password })
      });
      if (!resp.ok) {
        const b = (await safeReadJson(resp)) || {};
        return { success: false, error: b.message || 'Registration failed' };
      }
      const body = (await safeReadJson(resp)) || {};
      setUser(body.user || null);
      return { success: true };
    } catch (err: any) {
      console.error('Register failed:', err);
      return { success: false, error: err?.message || 'Registration failed' };
    }
  };

  const loginWithOAuth = async (provider: string) => {
    try {
      // Redirect to server-side OAuth endpoint
      window.location.href = `/api/auth/google`;
      return { ok: true };
    } catch (err: any) {
      console.error('OAuth failed:', err);
      return { ok: false, error: err?.message || 'OAuth failed' };
    }
  };

  const logout = async () => {
    try {
      await fetch(new URL('/api/auth/logout', window.location.origin).toString(), { method: 'POST', credentials: 'include' });
    } catch (e) {
      console.warn('Logout failed', e);
    }
    setUser(null);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    loginWithPassword,
    register,
    loginWithOAuth,
    logout,
    checkAuth
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
