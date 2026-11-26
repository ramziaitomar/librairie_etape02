// Barre de navigation responsive principale de LivresGourmands.net
import { useContext } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Button from "react-bootstrap/Button";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { CartContext } from "../context/CartContext";
import { AuthContext } from "../context/AuthContext";

function NavBar() {
  // Récupération du panier et de la session utilisateur via Context API
  const { totalItems } = useContext(CartContext);
  const { user, isAuthenticated, isAdminStaff, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <Navbar expand="lg" variant="dark" className="lg-navbar sticky-top py-2">
      <Container>
        <Navbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
          <i className="fa-solid fa-book-open" aria-hidden="true"></i>
          <span>LivresGourmands.net</span>
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="main-navbar-nav" aria-label="Ouvrir le menu" />

        <Navbar.Collapse id="main-navbar-nav">
          {/* Liens principaux de navigation */}
          <Nav className="me-auto ms-lg-3 gap-lg-2">
            <Nav.Link as={NavLink} to="/" end>
              <i className="fa-solid fa-house me-1" aria-hidden="true"></i>
              Accueil
            </Nav.Link>
            <Nav.Link as={NavLink} to="/listes-cadeaux">
              <i className="fa-solid fa-gift me-1" aria-hidden="true"></i>
              Listes de cadeaux
            </Nav.Link>
            {isAdminStaff && (
              <Nav.Link as={NavLink} to="/admin">
                <i className="fa-solid fa-gauge-high me-1" aria-hidden="true"></i>
                Dashboard Admin
              </Nav.Link>
            )}
          </Nav>

          {/* Actions utilisateur & panier */}
          <Nav className="align-items-lg-center gap-2">
            <Nav.Link as={NavLink} to="/panier" className="d-flex align-items-center">
              <i className="fa-solid fa-basket-shopping me-1" aria-hidden="true"></i>
              Panier
              <span className="lg-cart-badge" aria-label={`${totalItems} articles dans le panier`}>
                {totalItems}
              </span>
            </Nav.Link>

            {isAuthenticated ? (
              <div className="d-flex align-items-center gap-2 ms-lg-2">
                <span className="text-light small">
                  <i className="fa-solid fa-user-circle me-1" aria-hidden="true"></i>
                  {user.nom} <span className="badge bg-light text-dark ms-1">{user.role}</span>
                </span>
                <Button
                  size="sm"
                  variant="outline-light"
                  onClick={handleLogout}
                  aria-label="Se déconnecter"
                >
                  <i className="fa-solid fa-right-from-bracket me-1" aria-hidden="true"></i>
                  Déconnexion
                </Button>
              </div>
            ) : (
              <div className="d-flex gap-2 ms-lg-2">
                <Button as={Link} to="/login" size="sm" variant="outline-light">
                  Connexion
                </Button>
                <Button as={Link} to="/register" size="sm" className="btn-lg-primary">
                  Inscription
                </Button>
              </div>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavBar;
