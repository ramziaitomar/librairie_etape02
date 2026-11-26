// Page Panier dynamique : Context API + localStorage, SweetAlert2, total TTC et commande API
import { useState, useContext } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Table from "react-bootstrap/Table";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import api, { getBookImageUrl } from "../api/axios";
import { CartContext } from "../context/CartContext";
import { AuthContext } from "../context/AuthContext";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";

function Cart() {
  const { cart, subTotal, taxes, totalTTC, updateQuantity, removeFromCart, clearCart } =
    useContext(CartContext);
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();

  // Formulaire de livraison et paiement
  const [adresse, setAdresse] = useState("220 Rue Fleury Est, Montréal, QC");
  const [modeLivraison, setModeLivraison] = useState("Rapide");
  const [modePaiement, setModePaiement] = useState("CarteBancaire");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Suppression d'un article avec confirmation SweetAlert2 (style e-commerce-produits)
  const handleRemove = (item) => {
    Swal.fire({
      title: "Retirer cet ouvrage ?",
      text: `Voulez-vous supprimer "${item.titre}" de votre panier ?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b54a2a",
      cancelButtonColor: "#525b54",
      confirmButtonText: "Oui, supprimer",
      cancelButtonText: "Annuler",
    }).then((result) => {
      if (result.isConfirmed) {
        removeFromCart(item.id);
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: "Article retiré du panier",
          showConfirmButton: false,
          timer: 1800,
        });
      }
    });
  };

  // Validation de la commande via POST /api/commandes (transaction ACID + décrémentation stock)
  const handleCheckout = async (e) => {
    e.preventDefault();
    setError("");

    if (!isAuthenticated) {
      Swal.fire({
        icon: "info",
        title: "Connexion requise",
        text: "Veuillez vous connecter pour finaliser votre commande.",
        confirmButtonColor: "#2f4a32",
      }).then(() => navigate("/login"));
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        adresse_livraison: adresse,
        mode_livraison: modeLivraison,
        mode_paiement: modePaiement,
        items: cart.map((item) => ({
          ouvrage_id: item.id,
          quantite: item.quantity,
        })),
      };

      const res = await api.post("/commandes", payload);
      clearCart();
      Swal.fire({
        icon: "success",
        title: "Commande confirmée !",
        html: `Votre commande <strong>#${res.data?.data?.commande_id}</strong> d'un montant de <strong>${Number(
          res.data?.data?.total || subTotal
        ).toFixed(2)} $</strong> a été validée.`,
        confirmButtonColor: "#2f4a32",
      });
    } catch (err) {
      setError(err.friendlyMessage || "Erreur lors de la validation de la commande.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <NavBar />

      <main className="flex-grow-1">
        <Container className="py-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
            <h1 className="h2 mb-0">
              <i className="fa-solid fa-basket-shopping me-2" style={{ color: "#2f4a32" }} aria-hidden="true"></i>
              Mon Panier
            </h1>
            {cart.length > 0 && (
              <Button variant="outline-danger" size="sm" onClick={clearCart}>
                <i className="fa-solid fa-trash-can me-1" aria-hidden="true"></i>
                Vider le panier
              </Button>
            )}
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          {cart.length === 0 ? (
            <div className="lg-panel text-center py-5 shadow-sm">
              <i className="fa-solid fa-basket-shopping fa-3x text-muted mb-3" aria-hidden="true"></i>
              <h2 className="h4">Votre panier est vide</h2>
              <p className="text-muted mb-4">
                Ajoutez des livres culinaires pour commencer votre commande. Votre panier est sauvegardé automatiquement dans votre navigateur.
              </p>
              <Button as={Link} to="/" className="btn-lg-primary px-4">
                Parcourir le catalogue
              </Button>
            </div>
          ) : (
            <Row className="g-4">
              {/* Tableau des articles du panier */}
              <Col lg={8}>
                <div className="lg-panel shadow-sm">
                  <Table responsive hover className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Ouvrage</th>
                        <th>Prix unit.</th>
                        <th style={{ width: "130px" }}>Quantité</th>
                        <th>Sous-total</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cart.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className="d-flex align-items-center gap-3">
                              <img
                                src={getBookImageUrl(item.image_url)}
                                alt={item.titre}
                                width={64}
                                height={64}
                                className="rounded object-fit-cover border"
                              />
                              <div>
                                <Link
                                  to={`/produit/${item.id}`}
                                  className="fw-semibold text-dark text-decoration-none"
                                >
                                  {item.titre}
                                </Link>
                                <div className="small text-muted">{item.auteur}</div>
                              </div>
                            </div>
                          </td>
                          <td>{Number(item.prix).toFixed(2)} $</td>
                          <td>
                            <Form.Control
                              type="number"
                              min={1}
                              max={item.stock || 99}
                              value={item.quantity}
                              aria-label={`Quantité pour ${item.titre}`}
                              onChange={(e) => updateQuantity(item.id, e.target.value)}
                            />
                          </td>
                          <td className="fw-bold" style={{ color: "#b54a2a" }}>
                            {(item.prix * item.quantity).toFixed(2)} $
                          </td>
                          <td className="text-end">
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleRemove(item)}
                              aria-label={`Supprimer ${item.titre}`}
                            >
                              <i className="fa-solid fa-trash" aria-hidden="true"></i>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </Col>

              {/* Résumé TTC et formulaire de commande */}
              <Col lg={4}>
                <div className="lg-panel shadow-sm">
                  <h2 className="h4 mb-3">Résumé de la commande</h2>

                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">Sous-total HT</span>
                    <span>{subTotal.toFixed(2)} $</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">Taxes (TPS + TVQ 14.975%)</span>
                    <span>{taxes.toFixed(2)} $</span>
                  </div>
                  <hr />
                  <div className="d-flex justify-content-between fs-5 fw-bold mb-4">
                    <span>Total TTC</span>
                    <span style={{ color: "#b54a2a" }}>{totalTTC.toFixed(2)} $</span>
                  </div>

                  <Form onSubmit={handleCheckout}>
                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold">Adresse de livraison</Form.Label>
                      <Form.Control
                        type="text"
                        required
                        value={adresse}
                        onChange={(e) => setAdresse(e.target.value)}
                      />
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold">Mode de livraison</Form.Label>
                      <Form.Select
                        value={modeLivraison}
                        onChange={(e) => setModeLivraison(e.target.value)}
                      >
                        <option value="Standard">Standard (3-5 jours)</option>
                        <option value="Rapide">Rapide (48h)</option>
                        <option value="24h Chrono">24h Chrono</option>
                      </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label className="small fw-semibold">Mode de paiement</Form.Label>
                      <Form.Select
                        value={modePaiement}
                        onChange={(e) => setModePaiement(e.target.value)}
                      >
                        <option value="CarteBancaire">Carte bancaire</option>
                        <option value="PayPal">PayPal</option>
                      </Form.Select>
                    </Form.Group>

                    <div className="d-grid">
                      <Button type="submit" className="btn-lg-primary py-2" disabled={submitting}>
                        <i className="fa-solid fa-lock me-2" aria-hidden="true"></i>
                        {submitting ? "Validation en cours..." : "Valider la commande"}
                      </Button>
                    </div>
                  </Form>
                </div>
              </Col>
            </Row>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}

export default Cart;
