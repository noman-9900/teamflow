
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreUser = async () => {
      const token = localStorage.getItem("teamflow_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.data.user);
      } catch {
        localStorage.removeItem("teamflow_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreUser();
  }, []);

  const refreshUser = useCallback(async () => {
    const response = await api.get("/auth/me");
    const nextUser = response.data.data.user;
    setUser(nextUser);
    return nextUser;
  }, []);

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    const { user, token } = response.data.data;

    localStorage.setItem("teamflow_token", token);
    setUser(user);

    return user;
  };

  const register = async (details) => {
  const response = await api.post("/auth/register", details);

  return response.data.data;
};
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem("teamflow_token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}