// Composant carte d'ouvrage culinaire réutilisable (affiche stock, note et bouton d'ajout)
import { useContext } from "react";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import { CartContext } from "../context/CartContext";
import { getBookImageUrl } from "../api/axios";

function BookCard({ book }) {
  const { addToCart } = useContext(CartContext);
  const isOutOfStock = Number(book.stock) <= 0;

  // Gestion de l'ajout au panier avec retour visuel SweetAlert2
  const handleAdd = () => {
    const res = addToCart(book, 1);
    if (res.ok) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: res.message,
        showConfirmButton: false,
        timer: 2000,
      });
    } else {
      Swal.fire({
        icon: "warning",
        title: "Stock indisponible",
        text: res.message,
        confirmButtonColor: "#2f4a32",
      });
    }
  };

  return (
    <Card className="lg-book-card h-100">
      <Link
        to={`/produit/${book.id}`}
        className={`lg-book-img-wrap d-block text-decoration-none ${isOutOfStock ? "out-of-stock" : ""}`}
      >
        <img src={getBookImageUrl(book.image_url)} alt={`Couverture : ${book.titre}`} loading="lazy" />
        {isOutOfStock ? (
          <span className="lg-badge-stock bg-danger text-white">
            <i className="fa-solid fa-ban me-1" aria-hidden="true"></i>
            Épuisé
          </span>
        ) : (
          <span className="lg-badge-stock bg-success text-white">
            En stock ({book.stock})
          </span>
        )}
      </Link>

      <Card.Body className="d-flex flex-column">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="lg-badge-cat">{book.categorie_nom || "Gastronomie"}</span>
          <span className="small fw-semibold" title="Note moyenne des lecteurs">
            <i className="fa-solid fa-star lg-star me-1" aria-hidden="true"></i>
            {Number(book.note_moyenne || 0).toFixed(1)}
            <span className="text-muted ms-1">({book.nb_avis || 0})</span>
          </span>
        </div>

        <Card.Title className="fs-5 mb-1">
          <Link to={`/produit/${book.id}`} className="text-decoration-none text-dark">
            {book.titre}
          </Link>
        </Card.Title>
        <p className="text-muted small mb-2">Par {book.auteur}</p>
        <p className="small text-secondary flex-grow-1 mb-3">
          {book.description
            ? book.description.length > 95
              ? book.description.slice(0, 95) + "…"
              : book.description
            : "Ouvrage culinaire illustré."}
        </p>

        <div className="d-flex justify-content-between align-items-center pt-2 border-top">
          <span className="lg-price">{Number(book.prix).toFixed(2)} $</span>
          <div className="d-flex gap-2">
            <Button
              as={Link}
              to={`/produit/${book.id}`}
              size="sm"
              className="btn-lg-outline-olive"
            >
              Détails
            </Button>
            <Button
              size="sm"
              className="btn-lg-primary"
              disabled={isOutOfStock}
              onClick={handleAdd}
              aria-label={isOutOfStock ? `${book.titre} épuisé` : `Ajouter ${book.titre} au panier`}
            >
              <i className="fa-solid fa-cart-plus me-1" aria-hidden="true"></i>
              {isOutOfStock ? "Épuisé" : "Ajouter"}
            </Button>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
}

export default BookCard;
