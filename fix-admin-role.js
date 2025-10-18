import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function fixUserRole() {
  console.log('🔧 Démarrage du script de réparation du rôle admin...');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: '',
    database: process.env.DB_NAME || 'cyberguard'
  });

  try {
    // 1. Vérifier si l'utilisateur existe et quel est son rôle
    const [users] = await connection.execute('SELECT id, email, name, role FROM users LIMIT 10');
    console.log('\n📋 Utilisateurs trouvés:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name} (${user.email}) - Rôle: ${user.role || 'NON DÉFINI'}`);
    });

    if (users.length === 0) {
      console.log('\n❌ Aucun utilisateur trouvé dans la base de données');
      return;
    }

    // 2. Demander quel utilisateur mettre en admin
    console.log('\n💡 Entrez le numéro de l\'utilisateur à mettre en admin (1-' + users.length + ') ou tapez "all" pour tous les mettre en admin:');

    // Pour l'instant, on va mettre le premier utilisateur en admin
    const firstUser = users[0];
    console.log(`\n🔄 Mise à jour de l'utilisateur: ${firstUser.name} (${firstUser.email})`);

    // 3. Vérifier si la colonne role existe
    const [columns] = await connection.execute(`DESCRIBE users`);
    const roleColumnExists = columns.some(col => col.Field === 'role');

    if (!roleColumnExists) {
      console.log('⚠️  La colonne "role" n\'existe pas, création en cours...');
      await connection.execute(`
        ALTER TABLE users ADD COLUMN role ENUM('admin', 'analyst', 'premium', 'basic') DEFAULT 'basic'
      `);
      console.log('✅ Colonne "role" créée avec succès');
    }

    // 4. Vérifier si les autres colonnes admin existent
    const adminColumns = ['is_active', 'last_login', 'scan_count'];
    for (const column of adminColumns) {
      const [colCheck] = await connection.execute(`SHOW COLUMNS FROM users LIKE '${column}'`);
      if (colCheck.length === 0) {
        console.log(`⚠️  La colonne "${column}" n\'existe pas, création...`);
        if (column === 'is_active') {
          await connection.execute(`ALTER TABLE users ADD COLUMN ${column} BOOLEAN DEFAULT TRUE`);
        } else if (column === 'last_login') {
          await connection.execute(`ALTER TABLE users ADD COLUMN ${column} TIMESTAMP NULL`);
        } else if (column === 'scan_count') {
          await connection.execute(`ALTER TABLE users ADD COLUMN ${column} INT DEFAULT 0`);
        }
        console.log(`✅ Colonne "${column}" créée avec succès`);
      }
    }

    // 5. Mettre à jour le rôle de l'utilisateur
    await connection.execute(
      'UPDATE users SET role = ? WHERE id = ?',
      ['admin', firstUser.id]
    );

    console.log(`\n✅ Succès ! L'utilisateur ${firstUser.name} (${firstUser.email}) est maintenant admin !`);

    // 6. Vérifier la mise à jour
    const [updatedUser] = await connection.execute(
      'SELECT id, email, name, role FROM users WHERE id = ?',
      [firstUser.id]
    );

    console.log('\n📊 Confirmation des modifications:');
    console.log(`- ID: ${updatedUser[0].id}`);
    console.log(`- Nom: ${updatedUser[0].name}`);
    console.log(`- Email: ${updatedUser[0].email}`);
    console.log(`- Rôle: ${updatedUser[0].role}`);

    console.log('\n🎯 Instructions suivantes:');
    console.log('1. Déconnectez-vous de l\'application');
    console.log('2. Reconnectez-vous avec votre compte');
    console.log('3. Vous devriez voir "Rôle: admin" dans la sidebar');
    console.log('4. Le lien "Administration" devrait apparaître dans la navigation');
    console.log('5. Accédez à http://localhost:3000/admin');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await connection.end();
    console.log('\n🔚 Connexion à la base de données fermée');
  }
}

fixUserRole();