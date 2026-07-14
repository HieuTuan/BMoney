import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Predefined accounts
const ACCOUNTS = [
  { username: 'admin', password: 'admin123', role: 'admin', name: 'Quản trị viên' },
  { username: 'user', password: 'user123', role: 'user', name: 'Người dùng' },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bmoney_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (username, password) => {
    const account = ACCOUNTS.find(
      a => a.username === username && a.password === password
    );
    if (account) {
      const u = { username: account.username, role: account.role, name: account.name };
      setUser(u);
      localStorage.setItem('bmoney_user', JSON.stringify(u));
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('bmoney_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
