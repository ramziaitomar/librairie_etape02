// Pied de page de LivresGourmands.net
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="lg-footer py-4">
      <Container>
        <Row className="gy-3 align-items-center">
          <Col md={5}>
            <h5 className="brand-font text-white mb-1">
              <i className="fa-solid fa-book-open me-2" aria-hidden="true"></i>
              LivresGourmands.net
            </h5>
            <p className="small mb-0 opacity-75">
              Votre librairie en ligne dédiée à la gastronomie, la pâtisserie et aux saveurs du monde.
            </p>
          </Col>
          <Col md={4} className="small">
            <div className="d-flex flex-wrap gap-3">
              <Link to="/">Catalogue</Link>
              <Link to="/listes-cadeaux">Listes de cadeaux</Link>
              <Link to="/panier">Mon panier</Link>
              <Link to="/login">Mon compte</Link>
            </div>
          </Col>
          <Col md={3} className="text-md-end small opacity-75">
            <div>Institut Grasset — 420-WA6-AG</div>
            <div>Ramzi Ait Omar &amp; Oussama Ezziani</div>
          </Col>
        </Row>
      </Container>
    </footer>
  );
}

export default Footer;
