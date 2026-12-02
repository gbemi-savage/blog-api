import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, loginUser, registerUser } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem("blog_token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await getCurrentUser();
        setUser(data.user ?? data);
      } catch {
        localStorage.removeItem("blog_token");
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function login(details) {
    const data = await loginUser(details);
    localStorage.setItem("blog_token", data.token);
    setUser(data.user);
    return data;
  }

  async function register(details) {
    const data = await registerUser(details);
    localStorage.setItem("blog_token", data.token);
    setUser(data.user);
    return data;
  }

  function logout() {
    localStorage.removeItem("blog_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
