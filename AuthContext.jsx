import { createContext, useContext, useEffect, useState } from "react";
import api from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("sg_user") || "null"); }
    catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("sg_token");
    if (!token) { setLoading(false); return; }
    api.get("/auth/me")
      .then((r) => {
        setUser(r.data);
        localStorage.setItem("sg_user", JSON.stringify(r.data));
      })
      .catch(() => {
        localStorage.removeItem("sg_token");
        localStorage.removeItem("sg_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persist = (token, u) => {
    localStorage.setItem("sg_token", token);
    localStorage.setItem("sg_user", JSON.stringify(u));
    setUser(u);
  };

  const signup = async (payload) => {
    const { data } = await api.post("/auth/signup", payload);
    persist(data.token, data.user);
    return data.user;
  };

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    persist(data.token, data.user);
    return data.user;
  };

  const onboard = async (payload) => {
    const { data } = await api.post("/auth/onboard", payload);
    setUser(data);
    localStorage.setItem("sg_user", JSON.stringify(data));
    return data;
  };

  const logout = () => {
    localStorage.removeItem("sg_token");
    localStorage.removeItem("sg_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signup, login, onboard, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
