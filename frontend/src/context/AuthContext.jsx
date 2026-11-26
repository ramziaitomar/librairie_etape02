// Contexte d'authentification (gestion utilisateur connecté, rôle et JWT dans localStorage)
import { createContext, useState, useEffect } from "react";
import api from "../api/axios";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Initialisation depuis localStorage pour conserver la session après un F5
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("token") || null);

  // Vérifie la validité du token au chargement si présent
  useEffect(() => {
    const verifySession = async () => {
      if (!token) return;
      try {
        const res = await api.get("/users/me");
        if (res.data?.data) {
          setUser(res.data.data);
          localStorage.setItem("user", JSON.stringify(res.data.data));
        }
      } catch {
        // Si le token a expiré, on nettoie la session proprement
        logout();
      }
    };
    verifySession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connexion via POST /api/auth/login
  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const { token: jwtToken, user: userData } = res.data;
    localStorage.setItem("token", jwtToken);
    localStorage.setItem("user", JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
    return userData;
  };

  // Inscription via POST /api/auth/register
  const register = async (nom, email, password) => {
    const res = await api.post("/auth/register", { nom, email, password });
    return res.data;
  };

  // Déconnexion complète
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  const isAdminStaff =
    user && ["administrateur", "gestionnaire", "editeur"].includes(user.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isAdminStaff,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
