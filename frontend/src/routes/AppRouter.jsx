// Définition des routes de l'application React avec React Router et routes protégées
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "../pages/Home";
import ProductDetail from "../pages/ProductDetail";
import Cart from "../pages/Cart";
import GiftList from "../pages/GiftList";
import Login from "../pages/Login";
import Register from "../pages/Register";
import AdminDashboard from "../pages/AdminDashboard";
import ProtectedRoute from "../components/ProtectedRoute";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Pages publiques */}
        <Route path="/" element={<Home />} />
        <Route path="/produit/:id" element={<ProductDetail />} />
        <Route path="/panier" element={<Cart />} />
        <Route path="/listes-cadeaux" element={<GiftList />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Route protégée réservée au personnel (Administrateur / Gestionnaire / Éditeur) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["administrateur", "gestionnaire", "editeur"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Redirection par défaut vers l'accueil */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
