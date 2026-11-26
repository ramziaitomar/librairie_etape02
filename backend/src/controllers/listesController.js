const crypto = require('crypto');
const { pool, query } = require('../config/db');

// POST /api/listes : Créer une liste de cadeaux et générer un code de partage unique
async function createListe(req, res, next) {
  try {
    const { nom, items } = req.body;
    const proprietaireId = req.user.id;

    // Génération d'un token aléatoire lisible pour le partage
    const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
    const codePartage = `LISTE-${Date.now().toString().slice(-4)}-${randomHex}`;

    const result = await query(
      'INSERT INTO listes_cadeaux (nom, proprietaire_id, code_partage) VALUES (?, ?, ?)',
      [nom, proprietaireId, codePartage]
    );

    const listeId = result.insertId;

    // Si des articles initiaux ont été fournis
    if (items && Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        if (item.ouvrage_id) {
          await query(
            'INSERT INTO liste_items (liste_id, ouvrage_id, quantite_souhaitee) VALUES (?, ?, ?)',
            [listeId, item.ouvrage_id, parseInt(item.quantite_souhaitee, 10) || 1]
          );
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Liste de cadeaux créée avec succès.',
      data: {
        id: listeId,
        nom,
        code_partage: codePartage,
        url_partage: `/api/listes/${codePartage}`
      }
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/listes : Récupérer toutes les listes de cadeaux du client connecté
async function getMesListes(req, res, next) {
  try {
    const listes = await query(
      `SELECT lc.*
       FROM listes_cadeaux lc
       WHERE lc.proprietaire_id = ?
       ORDER BY lc.date_creation DESC`,
      [req.user.id]
    );

    const result = [];
    for (const liste of listes) {
      const items = await query(
        `SELECT li.id, li.ouvrage_id, li.quantite_souhaitee,
                o.titre, o.auteur, o.isbn, o.prix, o.stock, o.image_url
         FROM liste_items li
         JOIN ouvrages o ON li.ouvrage_id = o.id
         WHERE li.liste_id = ?`,
        [liste.id]
      );
      result.push({
        ...liste,
        items: items.map(it => ({ ...it, prix: parseFloat(it.prix) }))
      });
    }

    res.status(200).json({
      success: true,
      count: result.length,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/listes/:code : Consulter une liste de cadeaux par son code de partage (Ami / Public)
async function getListeByCode(req, res, next) {
  try {
    const { code } = req.params;

    const listes = await query(
      `SELECT lc.*, u.nom AS proprietaire_nom, u.email AS proprietaire_email
       FROM listes_cadeaux lc
       JOIN users u ON lc.proprietaire_id = u.id
       WHERE lc.code_partage = ?`,
      [code]
    );

    if (listes.length === 0) {
      return res.status(404).json({ success: false, message: 'Liste de cadeaux introuvable avec ce code de partage.' });
    }

    const liste = listes[0];

    // Récupérer les articles dans la liste avec leurs détails d'ouvrage
    const items = await query(
      `SELECT li.id, li.ouvrage_id, li.quantite_souhaitee,
              o.titre, o.auteur, o.isbn, o.prix, o.stock, o.image_url
       FROM liste_items li
       JOIN ouvrages o ON li.ouvrage_id = o.id
       WHERE li.liste_id = ?`,
      [liste.id]
    );

    res.status(200).json({
      success: true,
      data: {
        ...liste,
        items: items.map(it => ({
          ...it,
          prix: parseFloat(it.prix)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/listes/:id/items : Ajouter un ouvrage dans sa liste de cadeaux
async function addItemToListe(req, res, next) {
  try {
    const listeId = parseInt(req.params.id, 10);
    const { ouvrage_id, quantite_souhaitee = 1 } = req.body;

    const listes = await query('SELECT * FROM listes_cadeaux WHERE id = ?', [listeId]);
    if (listes.length === 0) {
      return res.status(404).json({ success: false, message: 'Liste de cadeaux introuvable.' });
    }

    // Seul le propriétaire peut modifier sa liste
    if (listes[0].proprietaire_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé : vous n êtes pas le propriétaire de cette liste.' });
    }

    // Vérifier l'ouvrage
    const books = await query('SELECT id FROM ouvrages WHERE id = ?', [ouvrage_id]);
    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }

    await query(
      `INSERT INTO liste_items (liste_id, ouvrage_id, quantite_souhaitee)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantite_souhaitee = quantite_souhaitee + VALUES(quantite_souhaitee)`,
      [listeId, ouvrage_id, parseInt(quantite_souhaitee, 10) || 1]
    );

    res.status(200).json({
      success: true,
      message: 'Article ajouté à la liste de cadeaux.'
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/listes/:id/acheter : Achat direct d'un ou plusieurs articles depuis la liste
async function acheterDepuisListe(req, res, next) {
  const connection = await pool.getConnection();

  try {
    const listeId = parseInt(req.params.id, 10);
    const buyerId = req.user.id;
    const { ouvrage_id, quantite = 1, adresse_livraison, mode_paiement = 'CarteBancaire' } = req.body;

    await connection.beginTransaction();

    const [listes] = await connection.query('SELECT * FROM listes_cadeaux WHERE id = ?', [listeId]);
    if (listes.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Liste de cadeaux introuvable.' });
    }

    // Vérifier que l'article figure dans la liste
    const [listItems] = await connection.query(
      'SELECT * FROM liste_items WHERE liste_id = ? AND ouvrage_id = ?',
      [listeId, ouvrage_id]
    );

    if (listItems.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cet ouvrage ne figure pas dans cette liste de cadeaux.'
      });
    }

    // Vérifier et décrémenter le stock dans la transaction
    const [books] = await connection.query(
      'SELECT id, titre, prix, stock FROM ouvrages WHERE id = ? FOR UPDATE',
      [ouvrage_id]
    );

    const book = books[0];
    const qty = parseInt(quantite, 10);

    if (book.stock < qty) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Stock insuffisant pour offrir "${book.titre}". Stock disponible : ${book.stock}`
      });
    }

    await connection.query('UPDATE ouvrages SET stock = stock - ? WHERE id = ?', [qty, ouvrage_id]);

    const total = parseFloat(book.prix) * qty;
    const providerPaymentId = `GIFT-PAY-${Date.now()}`;

    // Créer la commande au nom de l'acheteur (l'ami qui offre le cadeau)
    const [orderRes] = await connection.query(
      `INSERT INTO commandes (client_id, total, statut, adresse_livraison, mode_livraison, mode_paiement, payment_provider_id)
       VALUES (?, ?, 'payee', ?, 'Cadeau - Livraison au destinataire', ?, ?)`,
      [buyerId, total.toFixed(2), adresse_livraison || 'Adresse du destinataire de la liste', mode_paiement, providerPaymentId]
    );

    const commandeId = orderRes.insertId;

    await connection.query(
      'INSERT INTO commande_items (commande_id, ouvrage_id, quantite, prix_unitaire) VALUES (?, ?, ?, ?)',
      [commandeId, ouvrage_id, qty, book.prix]
    );

    await connection.query(
      'INSERT INTO payments (commande_id, provider, provider_payment_id, statut, amount) VALUES (?, ?, ?, ?, ?)',
      [commandeId, mode_paiement, providerPaymentId, 'SUCCEEDED', total.toFixed(2)]
    );

    // Mettre à jour la quantité souhaitée ou retirer l'item si comblé
    if (listItems[0].quantite_souhaitee <= qty) {
      await connection.query('DELETE FROM liste_items WHERE id = ?', [listItems[0].id]);
    } else {
      await connection.query('UPDATE liste_items SET quantite_souhaitee = quantite_souhaitee - ? WHERE id = ?', [qty, listItems[0].id]);
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: `Cadeau "${book.titre}" acheté avec succès depuis la liste !`,
      data: {
        commande_id: commandeId,
        cadeau: book.titre,
        quantite: qty,
        montant: total
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

module.exports = {
  createListe,
  getMesListes,
  getListeByCode,
  addItemToListe,
  acheterDepuisListe
};
