import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

async function setAdminPassword() {
  console.log('🔧 Configuration du mot de passe administrateur...');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: '',
    database: process.env.DB_NAME || 'cyberguard'
  });

  try {
    const email = 'admin@cyberguard.ai';
    const password = 'admin123';

    // Hasher le mot de passe
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Mettre à jour le mot de passe de l'admin
    await connection.execute(
      'UPDATE users SET password = ? WHERE email = ?',
      [hashedPassword, email]
    );

    console.log('✅ Mot de passe administrateur mis à jour avec succès !');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Mot de passe: ${password}`);
    console.log('');
    console.log('🌐 Accès administration:');
    console.log('   - Page de connexion admin: http://localhost:3000/admin-login');
    console.log('   - Panneau d\'administration: http://localhost:3000/admin');
    console.log('');
    console.log('⚠️  Pensez à changer le mot de passe par défaut après la première connexion !');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await connection.end();
    console.log('\n🔚 Connexion à la base de données fermée');
  }
}

setAdminPassword();