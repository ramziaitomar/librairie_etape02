// Configuration de Axios pour tous les appels vers l'API REST LivresGourmands.net
import axios from "axios";

// URL de base du serveur Back-end (utile aussi pour construire les URLs d'images)
export const API_ORIGIN = "http://localhost:3000";

// Création d'une instance Axios dédiée à l'API /api
const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// Intercepteur de requête : ajoute automatiquement le jeton JWT si présent dans localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur de réponse : formate un message d'erreur clair pour l'interface utilisateur
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      // Erreur réseau ou serveur Express hors ligne
      error.friendlyMessage =
        "Impossible de joindre le serveur LivresGourmands. Vérifiez que le Back-end tourne sur le port 3000.";
    } else {
      const serverMsg = error.response.data?.message;
      const firstValidation = error.response.data?.errors?.[0]?.msg;
      error.friendlyMessage =
        firstValidation || serverMsg || `Erreur serveur (${error.response.status}).`;
    }
    return Promise.reject(error);
  }
);

// Helper pour obtenir l'URL complète d'une couverture de livre
export function getBookImageUrl(imageUrl) {
  if (!imageUrl) return `${API_ORIGIN}/image/patisserie_francaise.jpg`;
  if (imageUrl.startsWith("http")) return imageUrl;
  return `${API_ORIGIN}/image/${imageUrl}`;
}

export default api;
