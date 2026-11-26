const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

// Connexion a la base de donnees MySQL avec les variables du fichier .env
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// Fonction pour executer une requete SQL
async function query(sql, params) {
  const [results] = await pool.execute(sql, params);
  return results;
}

// Fonction pour tester la connexion
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Connecte a la base de donnees MySQL : ' + process.env.DB_NAME);
    connection.release();
    return true;
  } catch (err) {
    console.log('Erreur de connexion a la base MySQL : ' + err.message);
    return false;
  }
}

module.exports = {
  pool,
  query,
  testConnection
};
