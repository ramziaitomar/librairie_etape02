const bcrypt = require('bcryptjs');
const { query } = require('../config/db');

// Récupérer le profil de l'utilisateur connecté
async function getMe(req, res, next) {
  try {
    const users = await query(
      'SELECT id, nom, email, role, actif, created_at, updated_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    res.status(200).json({
      success: true,
      data: users[0]
    });
  } catch (error) {
    next(error);
  }
}

// Récupérer la liste des utilisateurs (Réservé administrateur)
async function getAllUsers(req, res, next) {
  try {
    const users = await query(
      'SELECT id, nom, email, role, actif, created_at, updated_at FROM users ORDER BY id ASC'
    );
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
}

// Récupérer un utilisateur par ID
async function getUserById(req, res, next) {
  try {
    const targetId = parseInt(req.params.id, 10);

    // Seul un admin ou le propriétaire peut consulter les détails complets
    if (req.user.role !== 'administrateur' && req.user.id !== targetId) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé : vous ne pouvez consulter que votre propre profil.'
      });
    }

    const users = await query(
      'SELECT id, nom, email, role, actif, created_at, updated_at FROM users WHERE id = ?',
      [targetId]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    res.status(200).json({ success: true, data: users[0] });
  } catch (error) {
    next(error);
  }
}

// Mettre à jour un utilisateur (Admin ou propriétaire)
async function updateUser(req, res, next) {
  try {
    const targetId = parseInt(req.params.id, 10);

    // Vérifier que c'est l'utilisateur lui-même ou un administrateur
    if (req.user.role !== 'administrateur' && req.user.id !== targetId) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé : vous ne pouvez modifier que votre propre compte.'
      });
    }

    const { nom, email, password, role, actif } = req.body;

    const existingUsers = await query('SELECT * FROM users WHERE id = ?', [targetId]);
    if (existingUsers.length === 0) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    const currentUser = existingUsers[0];

    // Vérifier l'unicité de l'email si modifié
    if (email && email !== currentUser.email) {
      const emailCheck = await query('SELECT id FROM users WHERE email = ? AND id != ?', [email, targetId]);
      if (emailCheck.length > 0) {
        return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé par un autre compte.' });
      }
    }

    const updatedNom = nom !== undefined ? nom : currentUser.nom;
    const updatedEmail = email !== undefined ? email : currentUser.email;

    // Seul un admin peut modifier le rôle et le statut actif
    let updatedRole = currentUser.role;
    let updatedActif = currentUser.actif;

    if (req.user.role === 'administrateur') {
      if (role && ['client', 'editeur', 'gestionnaire', 'administrateur'].includes(role)) {
        updatedRole = role;
      }
      if (typeof actif === 'boolean') {
        updatedActif = actif;
      }
    }

    let updatedPasswordHash = currentUser.password_hash;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updatedPasswordHash = await bcrypt.hash(password, salt);
    }

    await query(
      'UPDATE users SET nom = ?, email = ?, password_hash = ?, role = ?, actif = ? WHERE id = ?',
      [updatedNom, updatedEmail, updatedPasswordHash, updatedRole, updatedActif, targetId]
    );

    res.status(200).json({
      success: true,
      message: 'Utilisateur mis à jour avec succès.',
      data: {
        id: targetId,
        nom: updatedNom,
        email: updatedEmail,
        role: updatedRole,
        actif: updatedActif
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMe,
  getAllUsers,
  getUserById,
  updateUser
};
