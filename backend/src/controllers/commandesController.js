const { pool, query } = require('../config/db');

// POST /api/commandes : Créer une commande avec transaction ACID et décrémentation du stock
async function createCommande(req, res, next) {
  const connection = await pool.getConnection();

  try {
    const clientId = req.user.id;
    const {
      adresse_livraison,
      mode_livraison = 'Standard',
      mode_paiement = 'CarteBancaire',
      items: customItems
    } = req.body;

    if (!adresse_livraison || adresse_livraison.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'L adresse de livraison est obligatoire.'
      });
    }

    // Récupérer les articles : soit passés directement, soit issus du panier actif
    let itemsToOrder = [];

    if (customItems && Array.isArray(customItems) && customItems.length > 0) {
      itemsToOrder = customItems;
    } else {
      // Lire depuis le panier actif
      const [activeCarts] = await connection.query(
        'SELECT id FROM panier WHERE client_id = ? AND actif = TRUE LIMIT 1',
        [clientId]
      );

      if (activeCarts.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Votre panier est vide. Veuillez ajouter des articles avant de commander.'
        });
      }

      const [cartItems] = await connection.query(
        'SELECT ouvrage_id, quantite FROM panier_items WHERE panier_id = ?',
        [activeCarts[0].id]
      );

      if (cartItems.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Votre panier est vide. Veuillez ajouter des articles avant de commander.'
        });
      }

      itemsToOrder = cartItems;
    }

    // Debut de la transaction
    await connection.beginTransaction();

    let grandTotal = 0;
    const resolvedOrderItems = [];

    // Verification du stock pour chaque ouvrage
    for (const item of itemsToOrder) {
      const ouvrageId = parseInt(item.ouvrage_id, 10);
      const quantiteDemandee = parseInt(item.quantite, 10);

      if (isNaN(ouvrageId) || isNaN(quantiteDemandee) || quantiteDemandee <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Données d article de commande invalides.'
        });
      }

      const [books] = await connection.query(
        'SELECT id, titre, prix, stock FROM ouvrages WHERE id = ? FOR UPDATE',
        [ouvrageId]
      );

      if (books.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: `L ouvrage ID #${ouvrageId} est introuvable.`
        });
      }

      const book = books[0];

      // Verification si le stock est suffisant
      if (book.stock < quantiteDemandee) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant pour l ouvrage "${book.titre}". Stock disponible : ${book.stock}, demandé : ${quantiteDemandee}. Transaction annulée.`
        });
      }

      // Mise a jour du stock
      await connection.query(
        'UPDATE ouvrages SET stock = stock - ? WHERE id = ?',
        [quantiteDemandee, ouvrageId]
      );

      const prixUnitaire = parseFloat(book.prix);
      const sousTotal = prixUnitaire * quantiteDemandee;
      grandTotal += sousTotal;

      resolvedOrderItems.push({
        ouvrage_id: ouvrageId,
        titre: book.titre,
        quantite: quantiteDemandee,
        prix_unitaire: prixUnitaire
      });
    }

    // Simulation du paiement
    const mockPaymentProviderId = `PAY-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    // Insertion de la commande
    const [orderResult] = await connection.query(
      `INSERT INTO commandes (client_id, total, statut, adresse_livraison, mode_livraison, mode_paiement, payment_provider_id)
       VALUES (?, ?, 'payee', ?, ?, ?, ?)`,
      [clientId, grandTotal.toFixed(2), adresse_livraison, mode_livraison, mode_paiement, mockPaymentProviderId]
    );

    const commandeId = orderResult.insertId;

    // Insertion des articles de la commande
    for (const item of resolvedOrderItems) {
      await connection.query(
        'INSERT INTO commande_items (commande_id, ouvrage_id, quantite, prix_unitaire) VALUES (?, ?, ?, ?)',
        [commandeId, item.ouvrage_id, item.quantite, item.prix_unitaire]
      );
    }

    // Insertion du paiement
    await connection.query(
      'INSERT INTO payments (commande_id, provider, provider_payment_id, statut, amount) VALUES (?, ?, ?, ?, ?)',
      [commandeId, mode_paiement, mockPaymentProviderId, 'SUCCEEDED', grandTotal.toFixed(2)]
    );

    // Nettoyage du panier actif
    const [userCarts] = await connection.query(
      'SELECT id FROM panier WHERE client_id = ? AND actif = TRUE',
      [clientId]
    );
    if (userCarts.length > 0) {
      await connection.query('DELETE FROM panier_items WHERE panier_id = ?', [userCarts[0].id]);
    }

    // Validation de la transaction
    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Commande validée et payée avec succès. Le stock a été décrémenté.',
      data: {
        commande_id: commandeId,
        client_id: clientId,
        total: parseFloat(grandTotal.toFixed(2)),
        statut: 'payee',
        adresse_livraison,
        mode_livraison,
        mode_paiement,
        payment_reference: mockPaymentProviderId,
        items: resolvedOrderItems,
        url_confirmation: `/api/commandes/${commandeId}`
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

// GET /api/commandes : Historique des commandes du client connecté (ou toutes si admin/gestionnaire)
async function getCommandes(req, res, next) {
  try {
    let sql = `
      SELECT c.*, u.nom AS client_nom, u.email AS client_email,
             COUNT(ci.id) AS nb_articles
      FROM commandes c
      JOIN users u ON c.client_id = u.id
      LEFT JOIN commande_items ci ON c.id = ci.commande_id
    `;
    const params = [];

    // Si rôle client, on filtre strictement sur ses propres commandes
    if (req.user.role === 'client') {
      sql += ' WHERE c.client_id = ?';
      params.push(req.user.id);
    }

    sql += ' GROUP BY c.id ORDER BY c.date DESC';

    const orders = await query(sql, params);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders.map(o => ({
        ...o,
        total: parseFloat(o.total)
      }))
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/commandes/:id : Détail complet d'une commande
async function getCommandeById(req, res, next) {
  try {
    const { id } = req.params;

    const orders = await query(
      `SELECT c.*, u.nom AS client_nom, u.email AS client_email
       FROM commandes c
       JOIN users u ON c.client_id = u.id
       WHERE c.id = ?`,
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Commande introuvable.' });
    }

    const order = orders[0];

    // Vérification des droits : client propriétaire ou personnel staff
    if (req.user.role === 'client' && order.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé : vous ne pouvez consulter que vos propres commandes.'
      });
    }

    // Récupérer les articles avec le prix historique
    const items = await query(
      `SELECT ci.id, ci.ouvrage_id, ci.quantite, ci.prix_unitaire,
              (ci.quantite * ci.prix_unitaire) AS sous_total,
              o.titre, o.auteur, o.isbn, o.image_url
       FROM commande_items ci
       JOIN ouvrages o ON ci.ouvrage_id = o.id
       WHERE ci.commande_id = ?`,
      [id]
    );

    // Récupérer les paiements (relation 1:N entre commandes et payments)
    const payments = await query('SELECT * FROM payments WHERE commande_id = ? ORDER BY created_at DESC', [id]);

    res.status(200).json({
      success: true,
      data: {
        ...order,
        total: parseFloat(order.total),
        items: items.map(item => ({
          ...item,
          prix_unitaire: parseFloat(item.prix_unitaire),
          sous_total: parseFloat(Number(item.sous_total).toFixed(2))
        })),
        paiement: payments[0] || null,
        paiements: payments
      }
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/commandes/:id/status : Mise à jour du statut (Admin / Gestionnaire)
async function updateStatus(req, res, next) {
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const { statut } = req.body;

    const allowedStatuses = ['en_cours', 'payee', 'annulee', 'expediee'];
    if (!allowedStatuses.includes(statut)) {
      return res.status(400).json({
        success: false,
        message: `Statut invalide. Valeurs autorisées : ${allowedStatuses.join(', ')}`
      });
    }

    await connection.beginTransaction();

    const [orders] = await connection.query('SELECT * FROM commandes WHERE id = ? FOR UPDATE', [id]);
    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Commande introuvable.' });
    }

    const order = orders[0];
    const oldStatus = order.statut;

    // Si on annule une commande qui avait été payée/validée, on réintègre le stock !
    if (statut === 'annulee' && oldStatus !== 'annulee') {
      const [items] = await connection.query('SELECT ouvrage_id, quantite FROM commande_items WHERE commande_id = ?', [id]);
      for (const item of items) {
        await connection.query('UPDATE ouvrages SET stock = stock + ? WHERE id = ?', [item.quantite, item.ouvrage_id]);
      }
    }

    await connection.query('UPDATE commandes SET statut = ? WHERE id = ?', [statut, id]);

    await connection.commit();

    res.status(200).json({
      success: true,
      message: `Statut de la commande #${id} mis à jour : ${statut}`,
      data: { id: parseInt(id, 10), ancien_statut: oldStatus, nouveau_statut: statut }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

module.exports = {
  createCommande,
  getCommandes,
  getCommandeById,
  updateStatus
};
