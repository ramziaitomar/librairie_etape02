const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

// Inscription d'un nouvel utilisateur
async function register(req, res, next) {
  try {
    const { nom, email, password, role } = req.body;

    // Verification de l'unicite de l'email
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Un compte avec cet email existe déjà.'
      });
    }

    // Hashage du mot de passe avec bcrypt
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Attribution du role
    const userRole = role && ['client', 'editeur', 'gestionnaire', 'administrateur'].includes(role) 
      ? role 
      : 'client';

    // Insertion du nouvel utilisateur dans la base
    const result = await query(
      'INSERT INTO users (nom, email, password_hash, role, actif) VALUES (?, ?, ?, ?, true)',
      [nom, email, passwordHash, userRole]
    );

    const newUserId = result.insertId;

    // Creation du jeton JWT
    const token = jwt.sign(
      { id: newUserId, email, role: userRole, nom },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'Utilisateur inscrit avec succès.',
      data: {
        id: newUserId,
        nom,
        email,
        role: userRole,
        token
      }
    });
  } catch (error) {
    next(error);
  }
}

// Connexion d'un utilisateur
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // Verification de l'utilisateur
    const users = await query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides (email ou mot de passe incorrect).'
      });
    }

    const user = users[0];

    // Verification si le compte est actif
    if (!user.actif) {
      return res.status(403).json({
        success: false,
        message: 'Ce compte utilisateur a été désactivé.'
      });
    }

    // Verification du mot de passe
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides (email ou mot de passe incorrect).'
      });
    }

    // Creation du jeton JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, nom: user.nom },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      token,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login
};
