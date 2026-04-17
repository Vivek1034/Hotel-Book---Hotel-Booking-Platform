import { createContext, useEffect, useMemo, useState } from "react";

import api from "../services/api";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("hotel_book_user");
    return stored ? JSON.parse(stored) : null;
  });

  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", {
        email: String(email || "").trim().toLowerCase(),
        password
      });
      localStorage.setItem("hotel_book_token", data.token);
      localStorage.setItem("hotel_book_user", JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        ...payload,
        name: String(payload?.name || "").trim(),
        email: String(payload?.email || "").trim().toLowerCase()
      });
      localStorage.setItem("hotel_book_token", data.token);
      localStorage.setItem("hotel_book_user", JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("hotel_book_token");
    localStorage.removeItem("hotel_book_user");
    setUser(null);
  };

  useEffect(() => {
    const userString = localStorage.getItem("hotel_book_user");
    if (userString && !user) {
      setUser(JSON.parse(userString));
    }
  }, [user]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, isAuthenticated: !!user }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
