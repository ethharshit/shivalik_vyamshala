import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { me } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('svg_token').then(async token => {
      if (token) {
        try {
          const r = await me();
          setUser(r.data.user);
        } catch (e) {
          await AsyncStorage.clear();
        }
      }
      setLoading(false);
    });
  }, []);

  const login = async (token, refreshToken, userData) => {
    await AsyncStorage.setItem('svg_token', token);
    await AsyncStorage.setItem('svg_refresh', refreshToken);
    setUser(userData);
  };

  const logout = async () => {
    // SECURITY: revoke refresh token server-side
    const refresh = await AsyncStorage.getItem('svg_refresh');
    try {
      if (refresh) await api.post('/auth/logout', { refreshToken: refresh });
    } catch (e) {
      // local logout proceeds even if server is unreachable
    }
    await AsyncStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
