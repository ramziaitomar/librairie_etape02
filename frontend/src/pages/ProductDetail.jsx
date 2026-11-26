// Page Fiche Produit : détails dynamiques (/api/ouvrages/:id), stock, avis, commentaires et ajout panier
import { useState, useEffect, useContext, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Badge from "react-bootstrap/Badge";
import Swal from "sweetalert2";
import api, { getBookImageUrl } from "../api/axios";
import { CartContext } from "../context/CartContext";
import { AuthContext } from "../context/AuthContext";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";

function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useContext(CartContext);
  const { isAuthenticated } = useContext(AuthContext);

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

  // Formulaire Avis (note 1-5 + texte)
  const [note, setNote] = useState(5);
  const [avisTexte, setAvisTexte] = useState("");
  const [avisFeedback, setAvisFeedback] = useState({ type: "", text: "" });

  // Formulaire Commentaire (soumis à modération éditeur)
  const [commentText, setCommentText] = useState("");
  const [commentFeedback, setCommentFeedback] = useState({ type: "", text: "" });

  // Chargement détaillé de l'ouvrage depuis l'API
  const fetchBook = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/ouvrages/${id}`);
      setBook(res.data?.data || null);
    } catch (err) {
      setError(err.friendlyMessage || "Ouvrage introuvable.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBook();
  }, [fetchBook]);

  const handleAddToCart = () => {
    const res = addToCart(book, quantity);
    if (res.ok) {
      Swal.fire({
        icon: "success",
        title: "Ajouté au panier !",
        text: `${quantity} × "${book.titre}" ajouté(s) à votre panier.`,
        confirmButtonColor: "#2f4a32",
      });
    } else {
      Swal.fire({
        icon: "warning",
        title: "Stock insuffisant",
        text: res.message,
        confirmButtonColor: "#b54a2a",
      });
    }
  };

  // Soumission d'un avis client (vérifie côté API que le client a acheté le livre)
  const handleSubmitAvis = async (e) => {
    e.preventDefault();
    setAvisFeedback({ type: "", text: "" });
    try {
      const res = await api.post(`/ouvrages/${id}/avis`, {
        note: Number(note),
        commentaire: avisTexte,
      });
      setAvisFeedback({ type: "success", text: res.data.message || "Avis enregistré !" });
      setAvisTexte("");
      fetchBook();
    } catch (err) {
      setAvisFeedback({
        type: "danger",
        text: err.friendlyMessage || "Impossible d'enregistrer l'avis.",
      });
    }
  };

  // Soumission d'un commentaire libre (modéré par un éditeur)
  const handleSubmitComment = async (e) => {
    e.preventDefault();
    setCommentFeedback({ type: "", text: "" });
    try {
      const res = await api.post(`/ouvrages/${id}/commentaires`, {
        contenu: commentText,
      });
      setCommentFeedback({
        type: "success",
        text:
          res.data.message ||
          "Commentaire soumis ! Il apparaîtra après validation par un éditeur.",
      });
      setCommentText("");
      fetchBook();
    } catch (err) {
      setCommentFeedback({
        type: "danger",
        text: err.friendlyMessage || "Erreur lors de l'envoi du commentaire.",
      });
    }
  };

  const isOutOfStock = book && Number(book.stock) <= 0;

  return (
    <div className="d-flex flex-column min-vh-100">
      <NavBar />

      <main className="flex-grow-1">
        <Container className="py-4">
          {/* Fil d'Ariane */}
          <nav aria-label="Fil d'Ariane" className="mb-3 small">
            <Link to="/" className="text-decoration-none" style={{ color: "#2f4a32" }}>
              <i className="fa-solid fa-arrow-left me-1" aria-hidden="true"></i>
              Retour au catalogue
            </Link>
          </nav>

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" style={{ color: "#2f4a32" }} />
            </div>
          ) : error || !book ? (
            <Alert variant="danger">{error || "Ouvrage introuvable."}</Alert>
          ) : (
            <>
              {/* Fiche principale de l'ouvrage */}
              <div className="lg-panel shadow-sm mb-4 p-4">
                <Row className="g-4 align-items-start">
                  <Col md={5}>
                    <div className={`rounded-3 overflow-hidden border ${isOutOfStock ? "opacity-75" : ""}`}>
                      <img
                        src={getBookImageUrl(book.image_url)}
                        alt={book.titre}
                        className="img-fluid w-100"
                        style={{ maxHeight: "420px", objectFit: "cover" }}
                      />
                    </div>
                  </Col>

                  <Col md={7}>
                    <span className="lg-badge-cat mb-2">
                      {book.categorie_nom || "Gastronomie"}
                    </span>
                    <h1 className="h2 fw-bold mb-2">{book.titre}</h1>
                    <p className="text-muted mb-3">
                      Par <strong>{book.auteur}</strong> · ISBN : <code>{book.isbn}</code>
                    </p>

                    <div className="d-flex align-items-center gap-3 mb-3">
                      <span className="display-6 fw-bold" style={{ color: "#b54a2a" }}>
                        {Number(book.prix).toFixed(2)} $
                      </span>
                      {isOutOfStock ? (
                        <Badge bg="danger" className="px-3 py-2">
                          <i className="fa-solid fa-ban me-1" aria-hidden="true"></i>
                          Produit épuisé (stock = 0)
                        </Badge>
                      ) : (
                        <Badge bg="success" className="px-3 py-2">
                          <i className="fa-solid fa-check me-1" aria-hidden="true"></i>
                          En stock : {book.stock} exemplaire(s)
                        </Badge>
                      )}
                    </div>

                    <p className="mb-4" style={{ lineHeight: 1.7 }}>
                      {book.description || "Aucune description détaillée disponible."}
                    </p>

                    {/* Sélection quantité + Ajout panier */}
                    {isOutOfStock ? (
                      <Alert variant="warning" className="mb-0">
                        <i className="fa-solid fa-circle-info me-2" aria-hidden="true"></i>
                        Cet ouvrage est temporairement en rupture de stock et ne peut pas être ajouté au panier.
                      </Alert>
                    ) : (
                      <Row className="g-2 align-items-end">
                        <Col xs={4} sm={3}>
                          <Form.Label htmlFor="qty-input" className="small fw-semibold mb-1">
                            Quantité
                          </Form.Label>
                          <Form.Control
                            id="qty-input"
                            type="number"
                            min={1}
                            max={book.stock}
                            value={quantity}
                            onChange={(e) =>
                              setQuantity(
                                Math.max(1, Math.min(book.stock, parseInt(e.target.value, 10) || 1))
                              )
                            }
                          />
                        </Col>
                        <Col xs={8} sm={9} className="d-flex gap-2 flex-wrap">
                          <Button className="btn-lg-primary px-4" onClick={handleAddToCart}>
                            <i className="fa-solid fa-cart-plus me-2" aria-hidden="true"></i>
                            Ajouter au panier
                          </Button>
                          <Button as={Link} to="/panier" className="btn-lg-outline-olive">
                            Voir mon panier
                          </Button>
                        </Col>
                      </Row>
                    )}
                  </Col>
                </Row>
              </div>

              {/* Avis vérifiés & Commentaires modérés */}
              <Row className="g-4">
                <Col lg={6}>
                  <div className="lg-panel h-100 shadow-sm">
                    <h2 className="h4 mb-3">
                      <i className="fa-solid fa-star lg-star me-2" aria-hidden="true"></i>
                      Avis des lecteurs ({book.avis?.length || 0})
                    </h2>

                    {book.avis && book.avis.length > 0 ? (
                      book.avis.map((a) => (
                        <div key={a.id} className="border-bottom pb-3 mb-3">
                          <div className="d-flex justify-content-between">
                            <strong>{a.client_nom}</strong>
                            <span className="lg-star fw-bold">
                              {"★".repeat(a.note)}
                              {"☆".repeat(5 - a.note)}
                            </span>
                          </div>
                          {a.commentaire && <p className="mb-1 mt-1 small">{a.commentaire}</p>}
                          <span className="text-muted" style={{ fontSize: "0.78rem" }}>
                            {new Date(a.date).toLocaleDateString("fr-CA")}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted small">Aucun avis publié pour cet ouvrage.</p>
                    )}

                    {/* Formulaire d'avis */}
                    <hr />
                    <h3 className="h6 fw-bold mb-2">Laisser un avis (achat vérifié requis)</h3>
                    {!isAuthenticated ? (
                      <p className="small text-muted">
                        <Link to="/login">Connectez-vous</Link> pour noter cet ouvrage.
                      </p>
                    ) : (
                      <Form onSubmit={handleSubmitAvis}>
                        {avisFeedback.text && (
                          <Alert variant={avisFeedback.type} className="py-2 small">
                            {avisFeedback.text}
                          </Alert>
                        )}
                        <Form.Group className="mb-2">
                          <Form.Label className="small">Note (1 à 5)</Form.Label>
                          <Form.Select value={note} onChange={(e) => setNote(e.target.value)}>
                            <option value={5}>5 — Excellent</option>
                            <option value={4}>4 — Très bon</option>
                            <option value={3}>3 — Correct</option>
                            <option value={2}>2 — Moyen</option>
                            <option value={1}>1 — Décevant</option>
                          </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-2">
                          <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Votre retour sur les recettes..."
                            value={avisTexte}
                            onChange={(e) => setAvisTexte(e.target.value)}
                          />
                        </Form.Group>
                        <Button type="submit" size="sm" className="btn-lg-olive">
                          Publier mon avis
                        </Button>
                      </Form>
                    )}
                  </div>
                </Col>

                <Col lg={6}>
                  <div className="lg-panel h-100 shadow-sm">
                    <h2 className="h4 mb-3">
                      <i className="fa-solid fa-comments me-2" style={{ color: "#2f4a32" }} aria-hidden="true"></i>
                      Commentaires ({book.commentaires?.length || 0})
                    </h2>

                    {book.commentaires && book.commentaires.length > 0 ? (
                      book.commentaires.map((c) => (
                        <div key={c.id} className="border-bottom pb-3 mb-3">
                          <div className="d-flex justify-content-between align-items-center">
                            <strong>{c.client_nom}</strong>
                            {!c.valide && (
                              <Badge bg="warning" text="dark">
                                En attente de modération
                              </Badge>
                            )}
                          </div>
                          <p className="mb-1 mt-1 small">{c.contenu}</p>
                          <span className="text-muted" style={{ fontSize: "0.78rem" }}>
                            {new Date(c.date_soumission).toLocaleDateString("fr-CA")}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted small">Aucun commentaire validé pour le moment.</p>
                    )}

                    {/* Formulaire commentaire */}
                    <hr />
                    <h3 className="h6 fw-bold mb-2">Poser une question ou commenter</h3>
                    {!isAuthenticated ? (
                      <p className="small text-muted">
                        <Link to="/login">Connectez-vous</Link> pour soumettre un commentaire.
                      </p>
                    ) : (
                      <Form onSubmit={handleSubmitComment}>
                        {commentFeedback.text && (
                          <Alert variant={commentFeedback.type} className="py-2 small">
                            {commentFeedback.text}
                          </Alert>
                        )}
                        <Form.Group className="mb-2">
                          <Form.Control
                            as="textarea"
                            rows={2}
                            required
                            placeholder="Écrivez votre commentaire (validé par un éditeur)..."
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                          />
                        </Form.Group>
                        <Button type="submit" size="sm" className="btn-lg-olive">
                          Envoyer le commentaire
                        </Button>
                      </Form>
                    )}
                  </div>
                </Col>
              </Row>
            </>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}

export default ProductDetail;
