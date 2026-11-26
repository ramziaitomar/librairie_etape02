// Composant de route protégée (vérifie la connexion JWT et les rôles autorisés)
import { useContext } from "react";
import { Navigate } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

function ProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, user } = useContext(AuthContext);

  // Redirection vers la page de connexion si l'utilisateur n'est pas authentifié
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Vérification du rôle si des rôles spécifiques sont exigés (ex: administrateur)
  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return (
      <Container className="py-5">
        <Alert variant="danger" className="shadow-sm">
          <Alert.Heading>
            <i className="fa-solid fa-lock me-2" aria-hidden="true"></i>
            Accès refusé
          </Alert.Heading>
          <p className="mb-3">
            Votre rôle actuel (<strong>{user?.role}</strong>) ne permet pas d&apos;accéder à cette section réservée au personnel ({allowedRoles.join(", ")}).
          </p>
          <Button as={Link} to="/" className="btn-lg-olive">
            Retour à l&apos;accueil
          </Button>
        </Alert>
      </Container>
    );
  }

  return children;
}

export default ProtectedRoute;
