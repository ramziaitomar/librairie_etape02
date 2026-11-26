// Page d'accueil : Carrousel gourmand, filtres dynamiques et catalogue relié à /api/ouvrages
import { useState, useEffect, useCallback } from "react";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Carousel from "react-bootstrap/Carousel";
import Form from "react-bootstrap/Form";
import InputGroup from "react-bootstrap/InputGroup";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import { Link } from "react-router-dom";
import api, { getBookImageUrl } from "../api/axios";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import BookCard from "../components/BookCard";

function Home() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // États des filtres dynamiques
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [showOutOfStock, setShowOutOfStock] = useState(true);

  // Chargement initial des catégories culinaires
  useEffect(() => {
    api
      .get("/categories")
      .then((res) => setCategories(res.data?.data || []))
      .catch(() => {});
  }, []);

  // Récupération dynamique des ouvrages depuis /api/ouvrages selon les filtres
  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (searchText.trim()) params.texte = searchText.trim();
      if (selectedCategory) params.categorie = selectedCategory;
      if (sortBy) params.tri = sortBy;
      if (showOutOfStock) params.inclure_epuises = "true";

      const response = await api.get("/ouvrages", { params });
      setBooks(response.data?.data || []);
    } catch (err) {
      setError(err.friendlyMessage || "Erreur lors du chargement du catalogue.");
    } finally {
      setLoading(false);
    }
  }, [searchText, selectedCategory, sortBy, showOutOfStock]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBooks();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchBooks]);

  const resetFilters = () => {
    setSearchText("");
    setSelectedCategory("");
    setSortBy("");
    setShowOutOfStock(true);
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <NavBar />

      <main className="flex-grow-1">
        <Container className="py-4">
          {/* Carrousel vitrine présentant l'univers LivresGourmands.net */}
          <Carousel className="mb-4 shadow-sm rounded-4 overflow-hidden" interval={5000}>
            <Carousel.Item>
              <div className="lg-hero-slide">
                <img
                  src={getBookImageUrl("patisserie_francaise.jpg")}
                  alt="Sélection pâtisserie française"
                />
                <div className="lg-hero-caption">
                  <span className="badge bg-warning text-dark mb-2 px-3 py-2">
                    Nouveautés Automne 2026
                  </span>
                  <h1 className="fw-bold mb-3">
                    L&apos;art culinaire à portée de main
                  </h1>
                  <p className="lead mb-4">
                    Découvrez nos plus beaux ouvrages de pâtisserie, bistronomie et cuisines du monde.
                  </p>
                  <div className="d-flex gap-2 flex-wrap">
                    <a href="#catalogue" className="btn btn-lg-primary px-4">
                      Explorer le catalogue
                    </a>
                    <Link to="/listes-cadeaux" className="btn btn-outline-light px-4">
                      <i className="fa-solid fa-gift me-2" aria-hidden="true"></i>
                      Listes de cadeaux
                    </Link>
                  </div>
                </div>
              </div>
            </Carousel.Item>

            <Carousel.Item>
              <div className="lg-hero-slide">
                <img
                  src={getBookImageUrl("cuisine_marocaine.jpg")}
                  alt="Saveurs et cuisines du monde"
                />
                <div className="lg-hero-caption">
                  <span className="badge bg-light text-dark mb-2 px-3 py-2">
                    Cuisines du Monde
                  </span>
                  <h2 className="fw-bold mb-3">
                    Épices, terroirs et recettes authentiques
                  </h2>
                  <p className="lead mb-4">
                    Du Maroc au Japon en passant par l&apos;Italie : voyagez depuis votre cuisine.
                  </p>
                  <Button
                    className="btn-lg-primary px-4"
                    onClick={() => {
                      setSelectedCategory("Cuisine du Monde");
                      document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    Voir Cuisine du Monde
                  </Button>
                </div>
              </div>
            </Carousel.Item>

            <Carousel.Item>
              <div className="lg-hero-slide">
                <img
                  src={getBookImageUrl("bistro_francais.jpg")}
                  alt="Gastronomie française et accords mets-vins"
                />
                <div className="lg-hero-caption">
                  <span className="badge bg-light text-dark mb-2 px-3 py-2">
                    Idées Cadeaux
                  </span>
                  <h2 className="fw-bold mb-3">
                    Créez et partagez votre liste gourmande
                  </h2>
                  <p className="lead mb-4">
                    Partagez votre code personnel avec vos amis pour recevoir les livres de vos rêves.
                  </p>
                  <Link to="/listes-cadeaux" className="btn btn-lg-primary px-4">
                    Accéder aux listes de cadeaux
                  </Link>
                </div>
              </div>
            </Carousel.Item>
          </Carousel>

          {/* Barre de filtres dynamiques */}
          <section id="catalogue" className="lg-panel mb-4 shadow-sm" aria-label="Filtres du catalogue">
            <Row className="g-3 align-items-end">
              <Col md={4}>
                <Form.Label htmlFor="search-books" className="fw-semibold small mb-1">
                  Rechercher un livre ou un auteur
                </Form.Label>
                <InputGroup>
                  <InputGroup.Text className="bg-white">
                    <i className="fa-solid fa-magnifying-glass text-muted" aria-hidden="true"></i>
                  </InputGroup.Text>
                  <Form.Control
                    id="search-books"
                    type="search"
                    placeholder="Ex: Pâtisserie, Maroc, Ramen..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                </InputGroup>
              </Col>

              <Col md={3}>
                <Form.Label htmlFor="filter-category" className="fw-semibold small mb-1">
                  Catégorie culinaire
                </Form.Label>
                <Form.Select
                  id="filter-category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="">Toutes les catégories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.nom}>
                      {cat.nom}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={3}>
                <Form.Label htmlFor="sort-books" className="fw-semibold small mb-1">
                  Trier par
                </Form.Label>
                <Form.Select
                  id="sort-books"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="">Nouveautés (par défaut)</option>
                  <option value="prix_asc">Prix croissant</option>
                  <option value="prix_desc">Prix décroissant</option>
                  <option value="notes">Meilleurs avis</option>
                  <option value="ventes">Meilleures ventes</option>
                </Form.Select>
              </Col>

              <Col md={2} className="d-grid">
                <Button variant="outline-secondary" onClick={resetFilters}>
                  <i className="fa-solid fa-rotate-left me-1" aria-hidden="true"></i>
                  Réinitialiser
                </Button>
              </Col>
            </Row>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-2 border-top">
              <Form.Check
                type="switch"
                id="toggle-out-of-stock"
                label="Afficher aussi les éditions épuisées (stock = 0)"
                checked={showOutOfStock}
                onChange={(e) => setShowOutOfStock(e.target.checked)}
                className="small fw-medium"
              />
              <span className="small text-muted">
                <strong>{books.length}</strong> ouvrage(s) affiché(s)
              </span>
            </div>
          </section>

          {/* Gestion des erreurs API */}
          {error && (
            <Alert variant="danger" className="d-flex justify-content-between align-items-center">
              <div>
                <i className="fa-solid fa-triangle-exclamation me-2" aria-hidden="true"></i>
                {error}
              </div>
              <Button size="sm" variant="outline-danger" onClick={fetchBooks}>
                Réessayer
              </Button>
            </Alert>
          )}

          {/* Grille responsive des ouvrages culinaires */}
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" role="status" style={{ color: "#2f4a32" }} />
              <p className="mt-2 text-muted">Chargement de la bibliothèque gourmande...</p>
            </div>
          ) : books.length === 0 ? (
            <div className="lg-panel text-center py-5">
              <i className="fa-solid fa-book-open fa-2x text-muted mb-3" aria-hidden="true"></i>
              <h3 className="h5">Aucun ouvrage ne correspond à votre recherche</h3>
              <p className="text-muted small mb-3">
                Essayez un autre mot-clé ou réinitialisez les filtres.
              </p>
              <Button className="btn-lg-olive" onClick={resetFilters}>
                Voir tout le catalogue
              </Button>
            </div>
          ) : (
            <Row className="g-4">
              {books.map((book) => (
                <Col key={book.id} xs={12} sm={6} lg={4} xl={3}>
                  <BookCard book={book} />
                </Col>
              ))}
            </Row>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}

export default Home;
