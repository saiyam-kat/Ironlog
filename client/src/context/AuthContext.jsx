import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../lib/api';
import { kgToUnit } from '../lib/bodyMetrics';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bodyModalOpen, setBodyModalOpen] = useState(false);
  const [dbHealth, setDbHealth] = useState({ status: 'checking', database: 'checking', message: '' });

  const refreshHealth = useCallback(async () => {
    try {
      const h = await api.health();
      setDbHealth(h);
      return h;
    } catch (err) {
      const fallback = {
        status: 'offline',
        database: 'offline',
        message: 'Backend server is offline. Make sure `npm run dev` is running.'
      };
      setDbHealth(fallback);
      return fallback;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      const health = await refreshHealth();
      const token = getStoredToken();

      if (!token || health.database !== 'connected') {
        if (mounted) setLoading(false);
        return;
      }

      try {
        const { user: currentUser } = await api.auth.me();
        if (mounted) setUser(currentUser);
      } catch (err) {
        if (err.status === 401) {
          setStoredToken(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    hydrate();
    return () => {
      mounted = false;
    };
  }, [refreshHealth]);

  const login = async (email, password) => {
    const data = await api.auth.login({ email, password });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshHealth();
    return data.user;
  };

  const register = async ({ name, email, password, preferredUnit, heightCm, bodyWeightKg }) => {
    const data = await api.auth.register({
      name,
      email,
      password,
      preferredUnit,
      heightCm,
      bodyWeightKg
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshHealth();
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const toggleUnit = async () => {
    if (!user) return;
    const nextUnit = user.preferredUnit === 'lbs' ? 'kg' : 'lbs';
    setUser((prev) => (prev ? { ...prev, preferredUnit: nextUnit } : prev));
    try {
      const { user: updated } = await api.auth.updatePreferences({ preferredUnit: nextUnit });
      setUser(updated);
    } catch (err) {
      console.error('Unit update failed:', err);
    }
  };

  const updateBodyProfile = async ({ heightCm, bodyWeightKg, name }) => {
    const { user: updated } = await api.auth.updatePreferences({
      heightCm,
      bodyWeightKg,
      ...(name ? { name } : {})
    });
    setUser(updated);
    return updated;
  };

  const unit = user?.preferredUnit || 'kg';
  const bodyWeightInUnit = user?.bodyWeightKg ? kgToUnit(user.bodyWeightKg, unit) : null;
  const hasBodyProfile = Boolean(user?.heightCm && user?.bodyWeightKg);

  return (
    <AuthContext.Provider
      value={{
        user,
        unit,
        bodyWeightInUnit,
        hasBodyProfile,
        bodyModalOpen,
        setBodyModalOpen,
        loading,
        dbHealth,
        refreshHealth,
        login,
        register,
        logout,
        toggleUnit,
        updateBodyProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
