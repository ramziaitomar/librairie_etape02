// Dashboard Administrateur protégé : CRUD Ouvrages, Suivi Commandes, Utilisateurs & Modération
import { useState, useEffect, useContext, useCallback } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Tabs from "react-bootstrap/Tabs";
import Tab from "react-bootstrap/Tab";
import Table from "react-bootstrap/Table";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Badge from "react-bootstrap/Badge";
import Alert from "react-bootstrap/Alert";
import Swal from "sweetalert2";
import api, { getBookImageUrl } from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";

const AVAILABLE_IMAGES = [
  "patisserie_francaise.jpg",
  "pain_levain.jpg",
  "bistro_francais.jpg",
  "cuisine_provence.jpg",
  "cuisine_marocaine.jpg",
  "cuisine_japonaise.jpg",
  "cuisine_italienne.jpg",
  "cuisine_sante.jpg",
  "accords_vins.jpg",
  "chocolat_collector.jpg",
];

const EMPTY_BOOK = {
  titre: "",
  auteur: "",
  isbn: "",
  description: "",
  prix: "",
  stock: 10,
  categorie_id: "",
  image_url: "patisserie_francaise.jpg",
};

function AdminDashboard() {
  const { user } = useContext(AuthContext);

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [pendingComments, setPendingComments] = useState([]);
  const [error, setError] = useState("");

  // État du modal Ajout / Modification d'un ouvrage
  const [showModal, setShowModal] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [formBook, setFormBook] = useState(EMPTY_BOOK);

  // Chargement centralisé des données du tableau de bord
  const loadDashboardData = useCallback(async () => {
    setError("");
    try {
      const [booksRes, catsRes, ordersRes] = await Promise.all([
        api.get("/ouvrages", { params: { all: "true" } }),
        api.get("/categories"),
        api.get("/commandes"),
      ]);
      setBooks(booksRes.data?.data || []);
      setCategories(catsRes.data?.data || []);
      setOrders(ordersRes.data?.data || []);

      if (user?.role === "administrateur") {
        const usersRes = await api.get("/users");
        setUsers(usersRes.data?.data || []);
      }

      if (["administrateur", "editeur"].includes(user?.role)) {
        const commRes = await api.get("/commentaires/en-attente");
        setPendingComments(commRes.data?.data || []);
      }
    } catch (err) {
      setError(err.friendlyMessage || "Erreur de chargement du tableau de bord.");
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Ouvrir le modal en mode création
  const openCreateModal = () => {
    setEditingBookId(null);
    setFormBook({
      ...EMPTY_BOOK,
      categorie_id: categories[0]?.id ? String(categories[0].id) : "1",
    });
    setShowModal(true);
  };

  // Ouvrir le modal en mode édition
  const openEditModal = (book) => {
    setEditingBookId(book.id);
    setFormBook({
      titre: book.titre,
      auteur: book.auteur,
      isbn: book.isbn,
      description: book.description || "",
      prix: book.prix,
      stock: book.stock,
      categorie_id: String(book.categorie_id),
      image_url: book.image_url || "patisserie_francaise.jpg",
    });
    setShowModal(true);
  };

  // Enregistrer création (POST) ou modification (PUT) d'un ouvrage
  const handleSaveBook = async (e) => {
    e.preventDefault();
    const payload = {
      ...formBook,
      prix: parseFloat(formBook.prix),
      stock: parseInt(formBook.stock, 10),
      categorie_id: parseInt(formBook.categorie_id, 10),
    };

    try {
      if (editingBookId) {
        await api.put(`/ouvrages/${editingBookId}`, payload);
      } else {
        await api.post("/ouvrages", payload);
      }
      setShowModal(false);
      await loadDashboardData();
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: editingBookId ? "Ouvrage modifié !" : "Nouvel ouvrage ajouté !",
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire("Erreur", err.friendlyMessage || "Impossible d'enregistrer l'ouvrage.", "error");
    }
  };

  // Supprimer un ouvrage (DELETE /api/ouvrages/:id)
  const handleDeleteBook = (book) => {
    Swal.fire({
      title: "Supprimer cet ouvrage ?",
      text: `L'ouvrage "${book.titre}" sera définitivement supprimé.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b54a2a",
      cancelButtonColor: "#525b54",
      confirmButtonText: "Oui, supprimer",
      cancelButtonText: "Annuler",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.delete(`/ouvrages/${book.id}`);
          await loadDashboardData();
          Swal.fire("Supprimé !", "L'ouvrage a été supprimé.", "success");
        } catch (err) {
          Swal.fire("Impossible", err.friendlyMessage || "Erreur de suppression.", "error");
        }
      }
    });
  };

  // Changer le statut d'une commande (PUT /api/commandes/:id)
  const handleOrderStatusChange = async (orderId, newStatut) => {
    try {
      await api.put(`/commandes/${orderId}`, { statut: newStatut });
      await loadDashboardData();
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: `Commande #${orderId} -> ${newStatut}`,
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (err) {
      Swal.fire("Erreur", err.friendlyMessage || "Mise à jour impossible.", "error");
    }
  };

  // Changer le rôle d'un utilisateur (Admin uniquement)
  const handleUserRoleChange = async (targetUser, newRole) => {
    try {
      await api.put(`/users/${targetUser.id}`, { role: newRole });
      await loadDashboardData();
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: `Rôle de ${targetUser.nom} mis à jour`,
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (err) {
      Swal.fire("Erreur", err.friendlyMessage || "Modification refusée.", "error");
    }
  };

  // Modérer un commentaire en attente
  const handleModerateComment = async (commentId, approve) => {
    try {
      if (approve) {
        await api.put(`/commentaires/${commentId}/valider`, { valide: true });
      } else {
        await api.delete(`/commentaires/${commentId}`);
      }
      await loadDashboardData();
    } catch (err) {
      Swal.fire("Erreur", err.friendlyMessage || "Action impossible.", "error");
    }
  };

  const totalRevenue = orders
    .filter((o) => o.statut !== "annulee")
    .reduce((acc, o) => acc + Number(o.total || 0), 0);

  return (
    <div className="d-flex flex-column min-vh-100">
      <NavBar />

      <main className="flex-grow-1">
        <Container className="py-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
            <div>
              <h1 className="h2 mb-1">
                <i className="fa-solid fa-gauge-high me-2" style={{ color: "#2f4a32" }} aria-hidden="true"></i>
                Tableau de bord Administrateur
              </h1>
              <p className="text-muted small mb-0">
                Connecté en tant que <strong>{user?.nom}</strong> ({user?.role})
              </p>
            </div>
            <Button className="btn-lg-primary" onClick={openCreateModal}>
              <i className="fa-solid fa-plus me-2" aria-hidden="true"></i>
              Ajouter un ouvrage
            </Button>
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          {/* Cartes KPI de synthèse */}
          <Row className="g-3 mb-4">
            <Col xs={6} lg={3}>
              <div className="lg-panel shadow-sm text-center">
                <div className="small text-muted">Ouvrages au catalogue</div>
                <div className="fs-2 fw-bold" style={{ color: "#2f4a32" }}>
                  {books.length}
                </div>
              </div>
            </Col>
            <Col xs={6} lg={3}>
              <div className="lg-panel shadow-sm text-center">
                <div className="small text-muted">Commandes totales</div>
                <div className="fs-2 fw-bold" style={{ color: "#b54a2a" }}>
                  {orders.length}
                </div>
              </div>
            </Col>
            <Col xs={6} lg={3}>
              <div className="lg-panel shadow-sm text-center">
                <div className="small text-muted">Chiffre d&apos;affaires</div>
                <div className="fs-2 fw-bold" style={{ color: "#2f4a32" }}>
                  {totalRevenue.toFixed(2)} $
                </div>
              </div>
            </Col>
            <Col xs={6} lg={3}>
              <div className="lg-panel shadow-sm text-center">
                <div className="small text-muted">Utilisateurs inscrits</div>
                <div className="fs-2 fw-bold" style={{ color: "#1f2421" }}>
                  {users.length || "—"}
                </div>
              </div>
            </Col>
          </Row>

          {/* Onglets de gestion */}
          <div className="lg-panel shadow-sm">
            <Tabs defaultActiveKey="ouvrages" className="mb-3">
              {/* ONGLET 1 : CRUD OUVRAGES */}
              <Tab eventKey="ouvrages" title={`Ouvrages (${books.length})`}>
                <Table responsive hover className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Couverture</th>
                      <th>Titre &amp; Auteur</th>
                      <th>Catégorie</th>
                      <th>Prix</th>
                      <th>Stock</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((book) => (
                      <tr key={book.id}>
                        <td>
                          <img
                            src={getBookImageUrl(book.image_url)}
                            alt={book.titre}
                            width={52}
                            height={52}
                            className="rounded object-fit-cover border"
                          />
                        </td>
                        <td>
                          <div className="fw-semibold">{book.titre}</div>
                          <div className="small text-muted">
                            {book.auteur} · <code>{book.isbn}</code>
                          </div>
                        </td>
                        <td>
                          <span className="lg-badge-cat">{book.categorie_nom}</span>
                        </td>
                        <td className="fw-semibold">{Number(book.prix).toFixed(2)} $</td>
                        <td>
                          {book.stock === 0 ? (
                            <Badge bg="danger">Épuisé (0)</Badge>
                          ) : (
                            <Badge bg="success">{book.stock}</Badge>
                          )}
                        </td>
                        <td className="text-end">
                          <div className="d-flex justify-content-end gap-2">
                            <Button
                              size="sm"
                              variant="outline-primary"
                              onClick={() => openEditModal(book)}
                            >
                              <i className="fa-solid fa-pen" aria-hidden="true"></i>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline-danger"
                              onClick={() => handleDeleteBook(book)}
                            >
                              <i className="fa-solid fa-trash" aria-hidden="true"></i>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Tab>

              {/* ONGLET 2 : SUIVI DES COMMANDES */}
              <Tab eventKey="commandes" title={`Commandes (${orders.length})`}>
                <Table responsive hover className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Client</th>
                      <th>Date</th>
                      <th>Livraison</th>
                      <th>Total</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="fw-bold">#{order.id}</td>
                        <td>
                          <div>{order.client_nom}</div>
                          <div className="small text-muted">{order.client_email}</div>
                        </td>
                        <td className="small">
                          {new Date(order.date).toLocaleDateString("fr-CA")}
                        </td>
                        <td className="small">
                          {order.mode_livraison} — {order.adresse_livraison}
                        </td>
                        <td className="fw-bold" style={{ color: "#b54a2a" }}>
                          {Number(order.total).toFixed(2)} $
                        </td>
                        <td style={{ minWidth: "160px" }}>
                          <Form.Select
                            size="sm"
                            value={order.statut}
                            onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                            aria-label={`Statut de la commande #${order.id}`}
                          >
                            <option value="en_cours">En cours</option>
                            <option value="payee">Payée</option>
                            <option value="expediee">Expédiée</option>
                            <option value="annulee">Annulée</option>
                          </Form.Select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Tab>

              {/* ONGLET 3 : UTILISATEURS (Admin uniquement) */}
              {user?.role === "administrateur" && (
                <Tab eventKey="users" title={`Utilisateurs (${users.length})`}>
                  <Table responsive hover className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nom</th>
                        <th>Courriel</th>
                        <th>Statut</th>
                        <th>Rôle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td>#{u.id}</td>
                          <td className="fw-semibold">{u.nom}</td>
                          <td>{u.email}</td>
                          <td>
                            <Badge bg={u.actif ? "success" : "secondary"}>
                              {u.actif ? "Actif" : "Inactif"}
                            </Badge>
                          </td>
                          <td style={{ maxWidth: "190px" }}>
                            <Form.Select
                              size="sm"
                              value={u.role}
                              onChange={(e) => handleUserRoleChange(u, e.target.value)}
                              aria-label={`Rôle de ${u.nom}`}
                            >
                              <option value="client">Client</option>
                              <option value="editeur">Éditeur</option>
                              <option value="gestionnaire">Gestionnaire</option>
                              <option value="administrateur">Administrateur</option>
                            </Form.Select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Tab>
              )}

              {/* ONGLET 4 : MODÉRATION DES COMMENTAIRES */}
              <Tab eventKey="commentaires" title={`Modération (${pendingComments.length})`}>
                {pendingComments.length === 0 ? (
                  <p className="text-muted small mb-0">
                    Aucun commentaire en attente de validation.
                  </p>
                ) : (
                  <Table responsive hover className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Ouvrage</th>
                        <th>Auteur</th>
                        <th>Commentaire</th>
                        <th className="text-end">Décision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingComments.map((c) => (
                        <tr key={c.id}>
                          <td className="fw-semibold">{c.ouvrage_titre}</td>
                          <td>{c.client_nom}</td>
                          <td className="small">{c.contenu}</td>
                          <td className="text-end">
                            <div className="d-flex justify-content-end gap-2">
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleModerateComment(c.id, true)}
                              >
                                Valider
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleModerateComment(c.id, false)}
                              >
                                Rejeter
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Tab>
            </Tabs>
          </div>
        </Container>
      </main>

      {/* Modal Ajout / Modification d'un ouvrage */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {editingBookId ? "Modifier l'ouvrage" : "Ajouter un nouvel ouvrage"}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveBook}>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label className="small fw-semibold">Titre *</Form.Label>
                <Form.Control
                  required
                  value={formBook.titre}
                  onChange={(e) => setFormBook({ ...formBook, titre: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label className="small fw-semibold">Auteur *</Form.Label>
                <Form.Control
                  required
                  value={formBook.auteur}
                  onChange={(e) => setFormBook({ ...formBook, auteur: e.target.value })}
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-semibold">ISBN *</Form.Label>
                <Form.Control
                  required
                  value={formBook.isbn}
                  onChange={(e) => setFormBook({ ...formBook, isbn: e.target.value })}
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-semibold">Prix ($) *</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formBook.prix}
                  onChange={(e) => setFormBook({ ...formBook, prix: e.target.value })}
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-semibold">Stock *</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  required
                  value={formBook.stock}
                  onChange={(e) => setFormBook({ ...formBook, stock: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label className="small fw-semibold">Catégorie *</Form.Label>
                <Form.Select
                  required
                  value={formBook.categorie_id}
                  onChange={(e) => setFormBook({ ...formBook, categorie_id: e.target.value })}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nom}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label className="small fw-semibold">Image de couverture</Form.Label>
                <Form.Select
                  value={formBook.image_url}
                  onChange={(e) => setFormBook({ ...formBook, image_url: e.target.value })}
                >
                  {AVAILABLE_IMAGES.map((img) => (
                    <option key={img} value={img}>
                      {img}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col xs={12}>
                <Form.Label className="small fw-semibold">Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formBook.description}
                  onChange={(e) => setFormBook({ ...formBook, description: e.target.value })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Annuler
            </Button>
            <Button type="submit" className="btn-lg-primary">
              {editingBookId ? "Enregistrer les modifications" : "Créer l'ouvrage"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Footer />
    </div>
  );
}

export default AdminDashboard;
