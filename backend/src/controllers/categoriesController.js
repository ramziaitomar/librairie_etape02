const { query } = require('../config/db');

// Récupérer toutes les catégories
async function getAllCategories(req, res, next) {
  try {
    const categories = await query('SELECT * FROM categories ORDER BY nom ASC');
    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    next(error);
  }
}

// Récupérer une catégorie par son ID
async function getCategoryById(req, res, next) {
  try {
    const categories = await query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'Catégorie introuvable.' });
    }
    res.status(200).json({ success: true, data: categories[0] });
  } catch (error) {
    next(error);
  }
}

// Créer une nouvelle catégorie (Editeur / Gestionnaire / Admin)
async function createCategory(req, res, next) {
  try {
    const { nom, description } = req.body;

    const existing = await query('SELECT id FROM categories WHERE nom = ?', [nom]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Une catégorie avec ce nom existe déjà.' });
    }

    const result = await query(
      'INSERT INTO categories (nom, description) VALUES (?, ?)',
      [nom, description || null]
    );

    res.status(201).json({
      success: true,
      message: 'Catégorie créée avec succès.',
      data: {
        id: result.insertId,
        nom,
        description
      }
    });
  } catch (error) {
    next(error);
  }
}

// Mettre à jour une catégorie
async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const { nom, description } = req.body;

    const existing = await query('SELECT * FROM categories WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Catégorie introuvable.' });
    }

    if (nom && nom !== existing[0].nom) {
      const duplicate = await query('SELECT id FROM categories WHERE nom = ? AND id != ?', [nom, id]);
      if (duplicate.length > 0) {
        return res.status(409).json({ success: false, message: 'Une autre catégorie porte déjà ce nom.' });
      }
    }

    const updatedNom = nom !== undefined ? nom : existing[0].nom;
    const updatedDesc = description !== undefined ? description : existing[0].description;

    await query('UPDATE categories SET nom = ?, description = ? WHERE id = ?', [updatedNom, updatedDesc, id]);

    res.status(200).json({
      success: true,
      message: 'Catégorie mise à jour avec succès.',
      data: { id: parseInt(id, 10), nom: updatedNom, description: updatedDesc }
    });
  } catch (error) {
    next(error);
  }
}

// Supprimer une catégorie
async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;

    // Vérifier si des ouvrages sont rattachés
    const books = await query('SELECT id FROM ouvrages WHERE categorie_id = ? LIMIT 1', [id]);
    if (books.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer cette catégorie car des ouvrages y sont encore associés.'
      });
    }

    const result = await query('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Catégorie introuvable.' });
    }

    res.status(200).json({ success: true, message: 'Catégorie supprimée avec succès.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
