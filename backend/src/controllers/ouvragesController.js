const { query } = require('../config/db');

// Liste des ouvrages avec filtres et respect de la règle métier (Stock > 0 par défaut)
async function getAllOuvrages(req, res, next) {
  try {
    const { texte, categorie, popularite, tri, min_prix, max_prix, all, inclure_epuises } = req.query;

    // Déterminer si l'on affiche aussi les ouvrages épuisés (admin ou affichage vitrine explicite)
    const canSeeOutOfStock = req.user && ['gestionnaire', 'editeur', 'administrateur'].includes(req.user.role);
    const showAll =
      (canSeeOutOfStock && (all === 'true' || all === '1')) ||
      inclure_epuises === 'true' ||
      inclure_epuises === '1';

    let sql = `
      SELECT o.id, o.titre, o.auteur, o.isbn, o.description, o.prix, o.stock,
             o.image_url, o.categorie_id, c.nom AS categorie_nom,
             COALESCE(AVG(a.note), 0) AS note_moyenne,
             COUNT(DISTINCT a.id) AS nb_avis,
             COALESCE(SUM(ci.quantite), 0) AS total_ventes
      FROM ouvrages o
      LEFT JOIN categories c ON o.categorie_id = c.id
      LEFT JOIN avis a ON o.id = a.ouvrage_id
      LEFT JOIN commande_items ci ON o.id = ci.ouvrage_id
      WHERE 1=1
    `;
    const params = [];

    // Afficher seulement les livres en stock par défaut
    if (!showAll) {
      sql += ' AND o.stock > 0';
    }

    // Filtre texte (titre, auteur, description)
    if (texte) {
      sql += ' AND (o.titre LIKE ? OR o.auteur LIKE ? OR o.description LIKE ?)';
      const searchPattern = `%${texte}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    // Filtre catégorie (par ID ou nom)
    if (categorie) {
      if (!isNaN(categorie)) {
        sql += ' AND o.categorie_id = ?';
        params.push(parseInt(categorie, 10));
      } else {
        sql += ' AND c.nom LIKE ?';
        params.push(`%${categorie}%`);
      }
    }

    // Filtre sur la fourchette de prix
    if (min_prix) {
      sql += ' AND o.prix >= ?';
      params.push(parseFloat(min_prix));
    }
    if (max_prix) {
      sql += ' AND o.prix <= ?';
      params.push(parseFloat(max_prix));
    }

    sql += ' GROUP BY o.id';

    // Tri selon le paramètre tri ou popularite
    if (tri === 'prix_asc') {
      sql += ' ORDER BY o.prix ASC, o.id DESC';
    } else if (tri === 'prix_desc') {
      sql += ' ORDER BY o.prix DESC, o.id DESC';
    } else if (popularite === 'ventes' || tri === 'ventes') {
      sql += ' ORDER BY total_ventes DESC, o.id DESC';
    } else if (popularite === 'notes' || tri === 'notes') {
      sql += ' ORDER BY note_moyenne DESC, nb_avis DESC';
    } else {
      sql += ' ORDER BY o.id DESC';
    }

    const books = await query(sql, params);

    // Formatage des nombres
    const formattedBooks = books.map(book => ({
      ...book,
      prix: parseFloat(book.prix),
      note_moyenne: parseFloat(Number(book.note_moyenne).toFixed(1)),
      total_ventes: parseInt(book.total_ventes, 10)
    }));

    res.status(200).json({
      success: true,
      count: formattedBooks.length,
      filtres_appliques: {
        stock_superieur_a_zero: !showAll,
        texte: texte || null,
        categorie: categorie || null
      },
      data: formattedBooks
    });
  } catch (error) {
    next(error);
  }
}

// Détail d'un ouvrage (incluant avis et commentaires validés)
async function getOuvrageById(req, res, next) {
  try {
    const { id } = req.params;

    const bookSql = `
      SELECT o.*, c.nom AS categorie_nom
      FROM ouvrages o
      LEFT JOIN categories c ON o.categorie_id = c.id
      WHERE o.id = ?
    `;
    const books = await query(bookSql, [id]);

    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }

    const book = books[0];

    // Récupérer les avis des clients
    const avis = await query(
      `SELECT a.id, a.client_id, u.nom AS client_nom, a.note, a.commentaire, a.date
       FROM avis a
       JOIN users u ON a.client_id = u.id
       WHERE a.ouvrage_id = ?
       ORDER BY a.date DESC`,
      [id]
    );

    // Récupérer les commentaires VALIDÉS (règle métier : seuls les validés sont visibles du public)
    const canSeePendingComments = req.user && ['editeur', 'administrateur'].includes(req.user.role);
    let commentSql = `
      SELECT c.id, c.client_id, u.nom AS client_nom, c.contenu, c.valide, c.date_soumission, c.date_validation
      FROM commentaires c
      JOIN users u ON c.client_id = u.id
      WHERE c.ouvrage_id = ?
    `;
    if (!canSeePendingComments) {
      commentSql += ' AND c.valide = TRUE';
    }
    commentSql += ' ORDER BY c.date_soumission DESC';

    const comments = await query(commentSql, [id]);

    res.status(200).json({
      success: true,
      data: {
        ...book,
        prix: parseFloat(book.prix),
        avis,
        commentaires: comments
      }
    });
  } catch (error) {
    next(error);
  }
}

// Créer un ouvrage (Gestionnaire / Editeur / Admin)
async function createOuvrage(req, res, next) {
  try {
    const { titre, auteur, isbn, description, prix, stock, categorie_id, image_url } = req.body;

    // Vérifier l'existence de la catégorie
    const cat = await query('SELECT id FROM categories WHERE id = ?', [categorie_id]);
    if (cat.length === 0) {
      return res.status(400).json({ success: false, message: 'Catégorie spécifiée inexistante.' });
    }

    // Vérifier l'unicité de l'ISBN
    const existing = await query('SELECT id FROM ouvrages WHERE isbn = ?', [isbn]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Un ouvrage avec cet ISBN existe déjà.' });
    }

    const finalImage = image_url && image_url.trim() !== '' ? image_url.trim() : 'patisserie_francaise.jpg';

    const result = await query(
      `INSERT INTO ouvrages (titre, auteur, isbn, description, prix, stock, categorie_id, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [titre, auteur, isbn, description || null, prix, stock !== undefined ? stock : 0, categorie_id, finalImage]
    );

    res.status(201).json({
      success: true,
      message: 'Ouvrage créé avec succès.',
      data: {
        id: result.insertId,
        titre,
        auteur,
        isbn,
        description: description || null,
        prix: parseFloat(prix),
        stock: parseInt(stock || 0, 10),
        categorie_id,
        image_url: finalImage
      }
    });
  } catch (error) {
    next(error);
  }
}

// Modifier un ouvrage
async function updateOuvrage(req, res, next) {
  try {
    const { id } = req.params;
    const { titre, auteur, isbn, description, prix, stock, categorie_id, image_url } = req.body;

    const books = await query('SELECT * FROM ouvrages WHERE id = ?', [id]);
    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }
    const current = books[0];

    if (categorie_id) {
      const cat = await query('SELECT id FROM categories WHERE id = ?', [categorie_id]);
      if (cat.length === 0) {
        return res.status(400).json({ success: false, message: 'Catégorie spécifiée inexistante.' });
      }
    }

    if (isbn && isbn !== current.isbn) {
      const duplicate = await query('SELECT id FROM ouvrages WHERE isbn = ? AND id != ?', [isbn, id]);
      if (duplicate.length > 0) {
        return res.status(409).json({ success: false, message: 'Un autre ouvrage porte déjà cet ISBN.' });
      }
    }

    const updated = {
      titre: titre !== undefined ? titre : current.titre,
      auteur: auteur !== undefined ? auteur : current.auteur,
      isbn: isbn !== undefined ? isbn : current.isbn,
      description: description !== undefined ? description : current.description,
      prix: prix !== undefined ? prix : current.prix,
      stock: stock !== undefined ? stock : current.stock,
      categorie_id: categorie_id !== undefined ? categorie_id : current.categorie_id,
      image_url: image_url !== undefined ? image_url : current.image_url
    };

    await query(
      `UPDATE ouvrages
       SET titre = ?, auteur = ?, isbn = ?, description = ?, prix = ?, stock = ?, categorie_id = ?, image_url = ?
       WHERE id = ?`,
      [updated.titre, updated.auteur, updated.isbn, updated.description, updated.prix, updated.stock, updated.categorie_id, updated.image_url, id]
    );

    res.status(200).json({
      success: true,
      message: 'Ouvrage mis à jour avec succès.',
      data: { id: parseInt(id, 10), ...updated }
    });
  } catch (error) {
    next(error);
  }
}

// Supprimer un ouvrage
async function deleteOuvrage(req, res, next) {
  try {
    const { id } = req.params;

    // Vérifier si des commandes contiennent cet ouvrage
    const orders = await query('SELECT id FROM commande_items WHERE ouvrage_id = ? LIMIT 1', [id]);
    if (orders.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer cet ouvrage : des commandes historiques le contiennent.'
      });
    }

    const result = await query('DELETE FROM ouvrages WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }

    res.status(200).json({ success: true, message: 'Ouvrage supprimé avec succès.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllOuvrages,
  getOuvrageById,
  createOuvrage,
  updateOuvrage,
  deleteOuvrage
};
