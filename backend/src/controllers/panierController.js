const { query } = require('../config/db');

// Helper pour récupérer ou créer le panier actif d'un client
async function getOrCreateActivePanier(clientId) {
  let carts = await query('SELECT * FROM panier WHERE client_id = ? AND actif = TRUE LIMIT 1', [clientId]);
  if (carts.length === 0) {
    const res = await query('INSERT INTO panier (client_id, actif) VALUES (?, TRUE)', [clientId]);
    return { id: res.insertId, client_id: clientId, actif: 1 };
  }
  return carts[0];
}

// GET /api/panier : Récupérer le panier actuel avec calcul automatique du total
async function getPanier(req, res, next) {
  try {
    const panier = await getOrCreateActivePanier(req.user.id);

    const items = await query(
      `SELECT pi.id, pi.panier_id, pi.ouvrage_id, pi.quantite, pi.prix_unitaire,
              (pi.quantite * pi.prix_unitaire) AS sous_total,
              o.titre, o.auteur, o.isbn, o.stock, o.image_url
       FROM panier_items pi
       JOIN ouvrages o ON pi.ouvrage_id = o.id
       WHERE pi.panier_id = ?
       ORDER BY pi.id ASC`,
      [panier.id]
    );

    const total = items.reduce((acc, item) => acc + parseFloat(item.sous_total), 0);

    res.status(200).json({
      success: true,
      data: {
        panier_id: panier.id,
        client_id: req.user.id,
        items: items.map(item => ({
          ...item,
          prix_unitaire: parseFloat(item.prix_unitaire),
          sous_total: parseFloat(Number(item.sous_total).toFixed(2))
        })),
        total: parseFloat(total.toFixed(2)),
        nombre_articles: items.reduce((sum, item) => sum + item.quantite, 0)
      }
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/panier/items : Ajouter un article dans le panier
async function addItem(req, res, next) {
  try {
    const { ouvrage_id, quantite } = req.body;
    const qty = parseInt(quantite, 10) || 1;

    // Vérifier l'ouvrage et son stock
    const books = await query('SELECT id, titre, prix, stock FROM ouvrages WHERE id = ?', [ouvrage_id]);
    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }
    const book = books[0];

    const panier = await getOrCreateActivePanier(req.user.id);

    // Vérifier si l'article est déjà dans le panier
    const existing = await query(
      'SELECT id, quantite FROM panier_items WHERE panier_id = ? AND ouvrage_id = ?',
      [panier.id, ouvrage_id]
    );

    const nouvelleQuantite = existing.length > 0 ? existing[0].quantite + qty : qty;

    // Vérification du stock disponible
    if (book.stock < nouvelleQuantite) {
      return res.status(400).json({
        success: false,
        message: `Stock insuffisant pour "${book.titre}". Stock disponible : ${book.stock}, quantité demandée : ${nouvelleQuantite}.`
      });
    }

    if (existing.length > 0) {
      await query(
        'UPDATE panier_items SET quantite = ?, prix_unitaire = ? WHERE id = ?',
        [nouvelleQuantite, book.prix, existing[0].id]
      );
    } else {
      await query(
        'INSERT INTO panier_items (panier_id, ouvrage_id, quantite, prix_unitaire) VALUES (?, ?, ?, ?)',
        [panier.id, ouvrage_id, nouvelleQuantite, book.prix]
      );
    }

    // Toucher au timestamp du panier
    await query('UPDATE panier SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [panier.id]);

    res.status(200).json({
      success: true,
      message: `Article "${book.titre}" ajouté au panier.`,
      data: {
        panier_id: panier.id,
        ouvrage_id: book.id,
        quantite: nouvelleQuantite,
        prix_unitaire: parseFloat(book.prix)
      }
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/panier/items/:id : Modifier la quantité d'un article
async function updateItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.id, 10);
    const { quantite } = req.body;
    const qty = parseInt(quantite, 10);

    const panier = await getOrCreateActivePanier(req.user.id);

    // Vérifier l'article dans le panier du client
    const items = await query(
      `SELECT pi.*, o.stock, o.titre
       FROM panier_items pi
       JOIN ouvrages o ON pi.ouvrage_id = o.id
       WHERE pi.id = ? AND pi.panier_id = ?`,
      [itemId, panier.id]
    );

    if (items.length === 0) {
      return res.status(404).json({ success: false, message: 'Article de panier introuvable dans votre panier actif.' });
    }

    const item = items[0];

    // Si la quantité demandée est <= 0, on supprime l'article
    if (qty <= 0) {
      await query('DELETE FROM panier_items WHERE id = ?', [itemId]);
      return res.status(200).json({
        success: true,
        message: `Article "${item.titre}" retiré du panier.`
      });
    }

    // Vérifier le stock
    if (item.stock < qty) {
      return res.status(400).json({
        success: false,
        message: `Stock insuffisant pour "${item.titre}". Stock disponible : ${item.stock}, quantité demandée : ${qty}.`
      });
    }

    await query('UPDATE panier_items SET quantite = ? WHERE id = ?', [qty, itemId]);
    await query('UPDATE panier SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [panier.id]);

    res.status(200).json({
      success: true,
      message: 'Quantité mise à jour avec succès.',
      data: {
        id: itemId,
        ouvrage_id: item.ouvrage_id,
        quantite: qty
      }
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/panier/items/:id : Retirer un article du panier
async function removeItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.id, 10);
    const panier = await getOrCreateActivePanier(req.user.id);

    const result = await query(
      'DELETE FROM panier_items WHERE id = ? AND panier_id = ?',
      [itemId, panier.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Article introuvable dans votre panier.' });
    }

    await query('UPDATE panier SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [panier.id]);

    res.status(200).json({
      success: true,
      message: 'Article retiré du panier avec succès.'
    });
  } catch (error) {
    next(error);
  }
}

// Tâche métier : Nettoyer / archiver les paniers inactifs (> 7 jours)
async function cleanExpiredCarts(req, res, next) {
  try {
    const result = await query(
      `UPDATE panier
       SET actif = FALSE
       WHERE actif = TRUE AND updated_at < NOW() - INTERVAL 7 DAY`
    );

    res.status(200).json({
      success: true,
      message: `Nettoyage des paniers inactifs effectué. ${result.affectedRows} paniers archivés.`
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPanier,
  addItem,
  updateItem,
  removeItem,
  cleanExpiredCarts
};
