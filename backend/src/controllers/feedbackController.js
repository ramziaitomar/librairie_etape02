const { query } = require('../config/db');

// POST /api/ouvrages/:id/avis : Ajouter un avis avec vérification stricte de l'achat préalable
async function addAvis(req, res, next) {
  try {
    const ouvrageId = parseInt(req.params.id, 10);
    const clientId = req.user.id;
    const { note, commentaire } = req.body;

    // Vérifier l'existence de l'ouvrage
    const books = await query('SELECT id, titre FROM ouvrages WHERE id = ?', [ouvrageId]);
    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }
    const book = books[0];

    // Verification si le client a deja achete l ouvrage
    const purchaseCheck = await query(
      `SELECT c.id
       FROM commandes c
       JOIN commande_items ci ON c.id = ci.commande_id
       WHERE c.client_id = ?
         AND ci.ouvrage_id = ?
         AND c.statut IN ('payee', 'expediee')
       LIMIT 1`,
      [clientId, ouvrageId]
    );

    if (purchaseCheck.length === 0) {
      return res.status(403).json({
        success: false,
        message: `Vous ne pouvez déposer un avis que pour un ouvrage que vous avez déjà acheté ("${book.titre}").`
      });
    }

    // Vérifier si le client a déjà noté cet ouvrage (1 avis par client/ouvrage)
    const existingAvis = await query(
      'SELECT id FROM avis WHERE client_id = ? AND ouvrage_id = ?',
      [clientId, ouvrageId]
    );

    if (existingAvis.length > 0) {
      // Mise à jour de l'avis existant
      await query(
        'UPDATE avis SET note = ?, commentaire = ?, date = CURRENT_TIMESTAMP WHERE id = ?',
        [note, commentaire || null, existingAvis[0].id]
      );

      return res.status(200).json({
        success: true,
        message: 'Votre avis a été mis à jour avec succès.',
        data: {
          id: existingAvis[0].id,
          ouvrage_id: ouvrageId,
          note: parseInt(note, 10),
          commentaire: commentaire || null
        }
      });
    }

    // Insertion d'un nouvel avis
    const result = await query(
      'INSERT INTO avis (client_id, ouvrage_id, note, commentaire) VALUES (?, ?, ?, ?)',
      [clientId, ouvrageId, note, commentaire || null]
    );

    res.status(201).json({
      success: true,
      message: 'Avis vérifié enregistré avec succès.',
      data: {
        id: result.insertId,
        ouvrage_id: ouvrageId,
        note: parseInt(note, 10),
        commentaire: commentaire || null
      }
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/ouvrages/:id/commentaires : Soumettre un commentaire (Marqué valide=false par défaut)
async function submitCommentaire(req, res, next) {
  try {
    const ouvrageId = parseInt(req.params.id, 10);
    const clientId = req.user.id;
    const { contenu } = req.body;

    const books = await query('SELECT id FROM ouvrages WHERE id = ?', [ouvrageId]);
    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Ouvrage introuvable.' });
    }

    // Par defaut le commentaire est non valide
    const result = await query(
      'INSERT INTO commentaires (client_id, ouvrage_id, contenu, valide) VALUES (?, ?, ?, FALSE)',
      [clientId, ouvrageId, contenu]
    );

    res.status(201).json({
      success: true,
      message: 'Commentaire soumis avec succès. Il sera visible publiquement après validation par un éditeur.',
      data: {
        id: result.insertId,
        ouvrage_id: ouvrageId,
        valide: false,
        statut_moderation: 'EN_ATTENTE_VALIDATION'
      }
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/commentaires/en-attente : Liste des commentaires à modérer (Editeur / Admin)
async function getPendingCommentaires(req, res, next) {
  try {
    const comments = await query(
      `SELECT c.*, u.nom AS auteur_nom, u.email AS auteur_email, o.titre AS ouvrage_titre
       FROM commentaires c
       JOIN users u ON c.client_id = u.id
       JOIN ouvrages o ON c.ouvrage_id = o.id
       WHERE c.valide = FALSE
       ORDER BY c.date_soumission ASC`
    );

    res.status(200).json({
      success: true,
      count: comments.length,
      data: comments
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/commentaires/:id/valider : Validation ou rejet d'un commentaire (Role Editeur / Admin)
async function moderateCommentaire(req, res, next) {
  try {
    const commentId = parseInt(req.params.id, 10);
    const editorId = req.user.id;
    const { valide } = req.body;

    const comments = await query('SELECT id FROM commentaires WHERE id = ?', [commentId]);
    if (comments.length === 0) {
      return res.status(404).json({ success: false, message: 'Commentaire introuvable.' });
    }

    const isValid = Boolean(valide);

    await query(
      `UPDATE commentaires
       SET valide = ?, date_validation = CURRENT_TIMESTAMP, valide_par = ?
       WHERE id = ?`,
      [isValid, editorId, commentId]
    );

    res.status(200).json({
      success: true,
      message: isValid 
        ? 'Commentaire approuvé et rendu public avec succès.'
        : 'Commentaire rejeté (masqué du public).',
      data: {
        id: commentId,
        valide: isValid,
        valide_par: editorId
      }
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/commentaires/:id : Supprimer un commentaire
async function deleteCommentaire(req, res, next) {
  try {
    const commentId = parseInt(req.params.id, 10);

    const comments = await query('SELECT * FROM commentaires WHERE id = ?', [commentId]);
    if (comments.length === 0) {
      return res.status(404).json({ success: false, message: 'Commentaire introuvable.' });
    }

    // Seul un admin, un éditeur ou l'auteur peut supprimer
    if (
      !['administrateur', 'editeur'].includes(req.user.role) &&
      comments[0].client_id !== req.user.id
    ) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }

    await query('DELETE FROM commentaires WHERE id = ?', [commentId]);

    res.status(200).json({ success: true, message: 'Commentaire supprimé.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  addAvis,
  submitCommentaire,
  getPendingCommentaires,
  moderateCommentaire,
  deleteCommentaire
};
