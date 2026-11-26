// Page de connexion (POST /api/auth/login) avec accès rapide aux comptes de démonstration
import { useState, useContext } from "react";
import Container from "react-bootstrap/Container";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";

function Login() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const userData = await login(email, password);
      if (["administrateur", "gestionnaire", "editeur"].includes(userData.role)) {
        navigate("/admin");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.friendlyMessage || "Identifiants invalides.");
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
                <i className="fa-solid fa-user-circle fa-3x mb-2" style={{ color: "#2f4a32" }} aria-hidden="true"></i>
                <h1 className="h3 mb-1">Connexion</h1>
                <p className="text-muted small mb-0">
                  Accédez à votre compte LivresGourmands.net
                </p>
              </div>

              {error && <Alert variant="danger">{error}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="login-email" className="fw-semibold small">
                    Adresse courriel
                  </Form.Label>
                  <Form.Control
                    id="login-email"
                    type="email"
                    required
                    placeholder="exemple@librairie.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label htmlFor="login-password" className="fw-semibold small">
                    Mot de passe
                  </Form.Label>
                  <Form.Control
                    id="login-password"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Form.Group>

                <div className="d-grid mb-3">
                  <Button type="submit" className="btn-lg-primary py-2" disabled={loading}>
                    {loading ? "Connexion..." : "Se connecter"}
                  </Button>
                </div>
              </Form>

              {/* Raccourcis utiles pour la démonstration */}
              <div className="p-3 rounded-3 bg-light border small mb-3">
                <div className="fw-semibold mb-2">Comptes de démonstration (Password123!) :</div>
                <div className="d-flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline-dark"
                    onClick={() => {
                      setEmail("admin@librairie.com");
                      setPassword("Password123!");
                    }}
                  >
                    Remplir Admin
                  </Button>
                  <Button
                    size="sm"
                    variant="outline-success"
                    onClick={() => {
                      setEmail("alice@example.com");
                      setPassword("Password123!");
                    }}
                  >
                    Remplir Client (Alice)
                  </Button>
                </div>
              </div>

              <p className="text-center small mb-0">
                Pas encore de compte ?{" "}
                <Link to="/register" className="fw-semibold" style={{ color: "#b54a2a" }}>
                  Créer un compte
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

export default Login;
