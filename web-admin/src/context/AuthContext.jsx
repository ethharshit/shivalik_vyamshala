import { createContext, useContext, useEffect, useState } from 'react';
import api, { me as fetchMe } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('svg_access_token');
    if (token) {
      fetchMe()
        .then(r => setUser(r.data.user))
        .catch(() => localStorage.clear())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = (accessToken, refreshToken, userData) => {
    localStorage.setItem('svg_access_token', accessToken);
    localStorage.setItem('svg_refresh_token', refreshToken);
    setUser(userData);
  };

  const logout = async () => {
    // SECURITY: revoke refresh token on server-side before clearing local
    const refreshToken = localStorage.getItem('svg_refresh_token');
    try {
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (e) {
      // even if logout fails server-side, clear local
    }
    localStorage.clear();
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
