// Contexte du panier dynamique avec persistance localStorage et synchronisation API optionnelle
import { createContext, useState, useEffect, useContext } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useContext(AuthContext);

  // Charger le panier depuis localStorage au démarrage (persistance entre les sessions / F5)
  const [cart, setCart] = useState(() => {
    try {
      const storedCart = localStorage.getItem("lg_cart");
      return storedCart ? JSON.parse(storedCart) : [];
    } catch {
      return [];
    }
  });

  // Sauvegarder automatiquement chaque modification du panier dans localStorage
  useEffect(() => {
    localStorage.setItem("lg_cart", JSON.stringify(cart));
  }, [cart]);

  // Ajouter un ouvrage au panier en vérifiant le stock disponible
  const addToCart = (book, quantity = 1) => {
    if (!book || book.stock <= 0) {
      return {
        ok: false,
        message: "Cet ouvrage est actuellement épuisé (stock = 0).",
      };
    }

    const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);
    let result = { ok: true, message: `"${book.titre}" ajouté au panier.` };

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === book.id);
      if (existingItem) {
        const nextQty = existingItem.quantity + qtyToAdd;
        if (nextQty > book.stock) {
          result = {
            ok: false,
            message: `Stock insuffisant : seulement ${book.stock} exemplaire(s) disponible(s).`,
          };
          return prevCart;
        }
        return prevCart.map((item) =>
          item.id === book.id ? { ...item, quantity: nextQty } : item
        );
      }

      if (qtyToAdd > book.stock) {
        result = {
          ok: false,
          message: `Stock insuffisant : seulement ${book.stock} exemplaire(s) disponible(s).`,
        };
        return prevCart;
      }

      return [
        ...prevCart,
        {
          id: book.id,
          titre: book.titre,
          auteur: book.auteur,
          prix: parseFloat(book.prix),
          stock: book.stock,
          image_url: book.image_url,
          categorie_nom: book.categorie_nom || "",
          quantity: qtyToAdd,
        },
      ];
    });

    // Synchronisation silencieuse avec l'API si l'utilisateur est connecté
    if (result.ok && isAuthenticated) {
      api
        .post("/panier/items", { ouvrage_id: book.id, quantite: qtyToAdd })
        .catch(() => {});
    }

    return result;
  };

  // Modifier la quantité d'un article dans le panier
  const updateQuantity = (bookId, newQuantity) => {
    const qty = parseInt(newQuantity, 10);
    if (isNaN(qty) || qty < 1) return;

    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.id !== bookId) return item;
        const clamped = Math.min(qty, item.stock || 99);
        return { ...item, quantity: clamped };
      })
    );
  };

  // Retirer un article du panier
  const removeFromCart = (bookId) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== bookId));
  };

  // Vider entièrement le panier
  const clearCart = () => {
    setCart([]);
  };

  // Calculs dérivés : nombre d'articles, sous-total HT et total TTC (TPS 5% + TVQ 9.975%)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subTotal = cart.reduce((sum, item) => sum + item.prix * item.quantity, 0);
  const taxes = subTotal * 0.14975;
  const totalTTC = subTotal + taxes;

  return (
    <CartContext.Provider
      value={{
        cart,
        totalItems,
        subTotal,
        taxes,
        totalTTC,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;
