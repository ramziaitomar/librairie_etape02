// Page d'inscription d'un nouveau client (POST /api/auth/register)
import { useState, useContext } from "react";
import Container from "react-bootstrap/Container";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { AuthContext } from "../context/AuthContext";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";

function Register() {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      await register(nom, email, password);
      await Swal.fire({
        icon: "success",
        title: "Compte créé !",
        text: "Vous pouvez maintenant vous connecter à LivresGourmands.net.",
        confirmButtonColor: "#2f4a32",
      });
      navigate("/login");
    } catch (err) {
      setError(err.friendlyMessage || "Erreur lors de l'inscription.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <NavBar />

      <main className="flex-grow-1 d-flex align-items-center py-5">
        <Container style={{ maxWidth: "480px" }}>
          <Card className="shadow-sm border-0 rounded-4">
            <Card.Body className="p-4">
              <div className="text-center mb-4">
                <i className="fa-solid fa-user-plus fa-3x mb-2" style={{ color: "#b54a2a" }} aria-hidden="true"></i>
                <h1 className="h3 mb-1">Créer un compte</h1>
                <p className="text-muted small mb-0">
                  Rejoignez la communauté LivresGourmands.net
                </p>
              </div>

              {error && <Alert variant="danger">{error}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="reg-nom" className="fw-semibold small">
                    Nom complet
                  </Form.Label>
                  <Form.Control
                    id="reg-nom"
                    type="text"
                    required
                    placeholder="Ex: Nadia Benali"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label htmlFor="reg-email" className="fw-semibold small">
                    Adresse courriel
                  </Form.Label>
                  <Form.Control
                    id="reg-email"
                    type="email"
                    required
                    placeholder="nadia@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label htmlFor="reg-password" className="fw-semibold small">
                    Mot de passe (min. 6 caractères)
                  </Form.Label>
                  <Form.Control
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label htmlFor="reg-confirm" className="fw-semibold small">
                    Confirmer le mot de passe
                  </Form.Label>
                  <Form.Control
                    id="reg-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </Form.Group>

                <div className="d-grid mb-3">
                  <Button type="submit" className="btn-lg-primary py-2" disabled={loading}>
                    {loading ? "Création..." : "S'inscrire"}
                  </Button>
                </div>
              </Form>

              <p className="text-center small mb-0">
                Déjà inscrit ?{" "}
                <Link to="/login" className="fw-semibold" style={{ color: "#2f4a32" }}>
                  Se connecter
                </Link>
              </p>
            </Card.Body>
          </Card>
        </Container>
      </main>

      <Footer />
    </div>
  );
}

export default Register;
