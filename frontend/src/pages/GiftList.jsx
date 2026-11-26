// Page Listes de cadeaux : Parcours Ami (recherche par code) & Parcours Client (création/gestion)
import { useState, useEffect, useContext } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import InputGroup from "react-bootstrap/InputGroup";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import api, { getBookImageUrl } from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { CartContext } from "../context/CartContext";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";

function GiftList() {
  const { isAuthenticated } = useContext(AuthContext);
  const { addToCart } = useContext(CartContext);

  // Parcours Ami : recherche d'une liste par code de partage
  const [shareCode, setShareCode] = useState("ALICE-ANNIV-2026");
  const [foundList, setFoundList] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);

  // Parcours Client : mes listes + création d'une liste + ajout d'un livre
  const [myLists, setMyLists] = useState([]);
  const [allBooks, setAllBooks] = useState([]);
  const [newListName, setNewListName] = useState("");
  const [selectedBookId, setSelectedBookId] = useState("");
  const [targetListId, setTargetListId] = useState("");

  useEffect(() => {
    api
      .get("/ouvrages")
      .then((res) => setAllBooks(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadMyLists = () => {
    if (!isAuthenticated) return;
    api
      .get("/listes")
      .then((res) => {
        const data = res.data?.data || [];
        setMyLists(data);
        if (data.length > 0 && !targetListId) {
          setTargetListId(String(data[0].id));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadMyLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Recherche publique par code (GET /api/listes/:code)
  const handleSearchCode = async (e) => {
    if (e) e.preventDefault();
    setSearchError("");
    setFoundList(null);
    if (!shareCode.trim()) return;
    setSearching(true);
    try {
      const res = await api.get(`/listes/${encodeURIComponent(shareCode.trim())}`);
      setFoundList(res.data?.data || null);
    } catch (err) {
      setSearchError(err.friendlyMessage || "Aucune liste trouvée pour ce code.");
    } finally {
      setSearching(false);
    }
  };

  // Créer une nouvelle liste de cadeaux (POST /api/listes)
  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      const res = await api.post("/listes", { nom: newListName.trim() });
      setNewListName("");
      loadMyLists();
      Swal.fire({
        icon: "success",
        title: "Liste créée !",
        html: `Votre code de partage : <code>${res.data?.data?.code_partage}</code>`,
        confirmButtonColor: "#2f4a32",
      });
    } catch (err) {
      Swal.fire("Erreur", err.friendlyMessage || "Impossible de créer la liste.", "error");
    }
  };

  // Ajouter un livre dans une de mes listes (POST /api/listes/:id/items)
  const handleAddBookToList = async (e) => {
    e.preventDefault();
    if (!targetListId || !selectedBookId) return;
    try {
      await api.post(`/listes/${targetListId}/items`, {
        ouvrage_id: Number(selectedBookId),
        quantite_souhaitee: 1,
      });
      loadMyLists();
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Ouvrage ajouté à votre liste !",
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (err) {
      Swal.fire("Erreur", err.friendlyMessage || "Ajout impossible.", "error");
    }
  };

  // Offrir un cadeau depuis la liste d'un ami (ajout au panier)
  const handleOfferGift = (item) => {
    const res = addToCart(
      {
        id: item.ouvrage_id,
        titre: item.titre,
        auteur: item.auteur,
        prix: item.prix,
        stock: item.stock,
        image_url: item.image_url,
      },
      1
    );
    if (res.ok) {
      Swal.fire({
        icon: "success",
        title: "Cadeau ajouté au panier !",
        text: `"${item.titre}" a été ajouté à votre panier pour l'offrir à ${foundList?.proprietaire_nom}.`,
        confirmButtonColor: "#2f4a32",
      });
    } else {
      Swal.fire("Indisponible", res.message, "warning");
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <NavBar />

      <main className="flex-grow-1">
        <Container className="py-4">
          <h1 className="h2 mb-2">
            <i className="fa-solid fa-gift me-2" style={{ color: "#b54a2a" }} aria-hidden="true"></i>
            Listes de cadeaux
          </h1>
          <p className="text-muted mb-4">
            Consultez la liste d&apos;un proche grâce à son code personnel ou créez votre propre liste gourmande.
          </p>

          <Row className="g-4">
            {/* Parcours Ami : accéder par code de partage */}
            <Col lg={6}>
              <div className="lg-panel shadow-sm h-100">
                <h2 className="h4 mb-3">
                  <i className="fa-solid fa-key me-2" style={{ color: "#2f4a32" }} aria-hidden="true"></i>
                  Parcours Ami — Accéder à une liste par code
                </h2>

                <Form onSubmit={handleSearchCode} className="mb-3">
                  <InputGroup>
                    <Form.Control
                      type="text"
                      placeholder="Ex: ALICE-ANNIV-2026"
                      value={shareCode}
                      onChange={(e) => setShareCode(e.target.value)}
                      aria-label="Code de partage de la liste"
                    />
                    <Button type="submit" className="btn-lg-olive" disabled={searching}>
                      {searching ? "Recherche..." : "Consulter"}
                    </Button>
                  </InputGroup>
                  <Form.Text className="text-muted">
                    Astuce démo : essayez le code <code>ALICE-ANNIV-2026</code>
                  </Form.Text>
                </Form>

                {searchError && <Alert variant="danger">{searchError}</Alert>}

                {foundList && (
                  <div className="border rounded-3 p-3 bg-light">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h3 className="h5 mb-0">{foundList.nom}</h3>
                        <small className="text-muted">
                          Créée par <strong>{foundList.proprietaire_nom}</strong>
                        </small>
                      </div>
                      <Badge bg="dark">{foundList.code_partage}</Badge>
                    </div>

                    {foundList.items?.length === 0 ? (
                      <p className="small text-muted mb-0 mt-2">
                        Tous les souhaits de cette liste ont déjà été comblés !
                      </p>
                    ) : (
                      <div className="d-flex flex-column gap-2 mt-3">
                        {foundList.items.map((item) => (
                          <div
                            key={item.id}
                            className="d-flex justify-content-between align-items-center bg-white p-2 rounded border"
                          >
                            <div className="d-flex align-items-center gap-2">
                              <img
                                src={getBookImageUrl(item.image_url)}
                                alt={item.titre}
                                width={48}
                                height={48}
                                className="rounded object-fit-cover"
                              />
                              <div>
                                <div className="fw-semibold small">{item.titre}</div>
                                <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                                  {Number(item.prix).toFixed(2)} $ · Souhaité : {item.quantite_souhaitee}
                                </div>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              className="btn-lg-primary"
                              disabled={item.stock <= 0}
                              onClick={() => handleOfferGift(item)}
                            >
                              <i className="fa-solid fa-gift me-1" aria-hidden="true"></i>
                              Offrir
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Col>

            {/* Parcours Client connecté : gérer mes listes */}
            <Col lg={6}>
              <div className="lg-panel shadow-sm h-100">
                <h2 className="h4 mb-3">
                  <i className="fa-solid fa-heart me-2" style={{ color: "#b54a2a" }} aria-hidden="true"></i>
                  Parcours Client — Mes listes de cadeaux
                </h2>

                {!isAuthenticated ? (
                  <Alert variant="info">
                    <Link to="/login" className="fw-semibold">
                      Connectez-vous
                    </Link>{" "}
                    pour créer une liste de cadeaux et obtenir votre code de partage personnel.
                  </Alert>
                ) : (
                  <>
                    <Form onSubmit={handleCreateList} className="mb-3">
                      <Form.Label className="small fw-semibold">
                        Créer une nouvelle liste
                      </Form.Label>
                      <InputGroup>
                        <Form.Control
                          type="text"
                          placeholder="Ex: Mes envies de Noël"
                          value={newListName}
                          onChange={(e) => setNewListName(e.target.value)}
                          required
                        />
                        <Button type="submit" className="btn-lg-primary">
                          Créer
                        </Button>
                      </InputGroup>
                    </Form>

                    {myLists.length > 0 && (
                      <Form onSubmit={handleAddBookToList} className="mb-4 p-3 rounded bg-light border">
                        <div className="small fw-semibold mb-2">Ajouter un livre à une liste</div>
                        <Row className="g-2">
                          <Col sm={5}>
                            <Form.Select
                              size="sm"
                              value={targetListId}
                              onChange={(e) => setTargetListId(e.target.value)}
                            >
                              {myLists.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.nom}
                                </option>
                              ))}
                            </Form.Select>
                          </Col>
                          <Col sm={5}>
                            <Form.Select
                              size="sm"
                              value={selectedBookId}
                              onChange={(e) => setSelectedBookId(e.target.value)}
                              required
                            >
                              <option value="">Choisir un livre...</option>
                              {allBooks.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.titre}
                                </option>
                              ))}
                            </Form.Select>
                          </Col>
                          <Col sm={2} className="d-grid">
                            <Button type="submit" size="sm" className="btn-lg-olive">
                              +
                            </Button>
                          </Col>
                        </Row>
                      </Form>
                    )}

                    {myLists.length === 0 ? (
                      <p className="text-muted small">
                        Vous n&apos;avez pas encore créé de liste de cadeaux.
                      </p>
                    ) : (
                      myLists.map((liste) => (
                        <div key={liste.id} className="border rounded-3 p-3 mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <strong>{liste.nom}</strong>
                            <Badge bg="secondary">{liste.code_partage}</Badge>
                          </div>
                          <ul className="small mb-0 ps-3">
                            {liste.items?.length > 0 ? (
                              liste.items.map((it) => (
                                <li key={it.id}>
                                  {it.titre} ({Number(it.prix).toFixed(2)} $) × {it.quantite_souhaitee}
                                </li>
                              ))
                            ) : (
                              <li className="text-muted">Aucun livre ajouté pour l&apos;instant.</li>
                            )}
                          </ul>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </Col>
          </Row>
        </Container>
      </main>

      <Footer />
    </div>
  );
}

export default GiftList;
