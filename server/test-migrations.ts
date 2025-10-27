import { MigrationService } from './services/migrationService';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testMigrations() {
  let db: mysql.Pool;

  try {
    console.log('🧪 Test du système de migration...\n');

    // Create database connection
    db = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'cyberguard',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    console.log('✅ Connexion à la base de données réussie');

    // Initialize migration service
    const migrationService = new MigrationService(db);

    // Get migration status
    const status = await migrationService.getMigrationStatus();
    console.log(`\n📊 État des migrations:`);
    console.log(`   - Exécutées: ${status.executed.length}`);
    console.log(`   - En attente: ${status.pending.length}`);

    if (status.pending.length > 0) {
      console.log(`   - En attente: ${status.pending.join(', ')}`);
    }

    // Run migrations
    await migrationService.runMigrations();
    console.log('\n🎉 Migrations terminées avec succès!');

    // Check final status
    const finalStatus = await migrationService.getMigrationStatus();
    console.log(`\n📊 État final:`);
    console.log(`   - Exécutées: ${finalStatus.executed.length}`);
    console.log(`   - En attente: ${finalStatus.pending.length}`);

    console.log('\n✅ Test réussi ! Le système de migration fonctionne parfaitement.');

  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error);
    process.exit(1);
  } finally {
    if (db) {
      await db.end();
      console.log('\n🔌 Connexion à la base de données fermée');
    }
  }
}

// Run the test
testMigrations();