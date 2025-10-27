import { migrations, migrationOrder } from '../migrations';
import { extendedMigrations, extendedMigrationOrder } from '../migrations/extended-migrations';

export class MigrationService {
  private db: any;

  constructor(db: any) {
    this.db = db;
  }

  async initializeMigrations(): Promise<void> {
    try {
      // First create migration_history table if it doesn't exist
      await this.createMigrationHistoryTable();
      console.log('📋 Migration history table initialized');
    } catch (error) {
      console.error('❌ Failed to initialize migration history:', error);
      throw error;
    }
  }

  private async createMigrationHistoryTable(): Promise<void> {
    const migrationHistoryTable = migrations.find(m => m.version === '004');
    if (migrationHistoryTable) {
      await this.db.execute(migrationHistoryTable.up);
    }
  }

  async getExecutedMigrations(): Promise<string[]> {
    try {
      const [rows] = await this.db.execute(
        'SELECT version FROM migration_history ORDER BY version'
      );
      return rows.map((row: any) => row.version);
    } catch (error) {
      // If migration_history table doesn't exist, return empty array
      return [];
    }
  }

  async runMigrations(): Promise<void> {
    try {
      console.log('🔄 Starting database migrations...');

      // Get already executed migrations
      const executedMigrations = await this.getExecutedMigrations();
      console.log(`📊 Found ${executedMigrations.length} executed migrations`);

      // Combine all migration orders
      const allMigrations = [...migrationOrder, ...extendedMigrationOrder];
      const allMigrationFiles = [...migrations, ...extendedMigrations];

      // Run pending migrations in order
      for (const version of allMigrations) {
        if (!executedMigrations.includes(version)) {
          await this.runMigrationWithFile(version, allMigrationFiles);
        } else {
          console.log(`✅ Migration ${version} already executed`);
        }
      }

      console.log('🎉 All migrations completed successfully!');
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  private async runMigration(version: string): Promise<void> {
    const migration = migrations.find(m => m.version === version);
    if (!migration) {
      throw new Error(`Migration ${version} not found`);
    }

    try {
      console.log(`⬆️  Running migration ${version}: ${migration.name}`);

      // Execute the migration
      await this.db.execute(migration.up);

      // Record that this migration was executed
      await this.db.execute(
        'INSERT INTO migration_history (version, name) VALUES (?, ?)',
        [migration.version, migration.name]
      );

      console.log(`✅ Migration ${version} completed successfully`);
    } catch (error) {
      console.error(`❌ Migration ${version} failed:`, error);
      throw error;
    }
  }

  private async runMigrationWithFile(version: string, allMigrations: any[]): Promise<void> {
    const migration = allMigrations.find(m => m.version === version);
    if (!migration) {
      throw new Error(`Migration ${version} not found`);
    }

    try {
      console.log(`⬆️  Running migration ${version}: ${migration.name}`);

      // Execute the migration
      await this.db.execute(migration.up);

      // Record that this migration was executed
      await this.db.execute(
        'INSERT INTO migration_history (version, name) VALUES (?, ?)',
        [migration.version, migration.name]
      );

      console.log(`✅ Migration ${version} completed successfully`);
    } catch (error) {
      console.error(`❌ Migration ${version} failed:`, error);
      throw error;
    }
  }

  async rollbackMigration(version: string): Promise<void> {
    const migration = migrations.find(m => m.version === version);
    if (!migration || !migration.down) {
      throw new Error(`Rollback for migration ${version} not available`);
    }

    try {
      console.log(`⬇️  Rolling back migration ${version}: ${migration.name}`);

      // Execute the rollback
      await this.db.execute(migration.down);

      // Remove from migration history
      await this.db.execute(
        'DELETE FROM migration_history WHERE version = ?',
        [version]
      );

      console.log(`✅ Rollback ${version} completed successfully`);
    } catch (error) {
      console.error(`❌ Rollback ${version} failed:`, error);
      throw error;
    }
  }

  async getMigrationStatus(): Promise<{ pending: string[], executed: string[] }> {
    const executed = await this.getExecutedMigrations();
    const allMigrations = [...migrationOrder, ...extendedMigrationOrder];
    const pending = allMigrations.filter(version => !executed.includes(version));

    return { executed, pending };
  }

  async resetDatabase(): Promise<void> {
    try {
      console.log('🗑️  Resetting database...');

      // Get executed migrations in reverse order
      const executed = await this.getExecutedMigrations();
      const reversedExecuted = executed.reverse();

      // Rollback all migrations
      for (const version of reversedExecuted) {
        const migration = migrations.find(m => m.version === version);
        if (migration?.down) {
          await this.rollbackMigration(version);
        }
      }

      console.log('✅ Database reset completed');
    } catch (error) {
      console.error('❌ Database reset failed:', error);
      throw error;
    }
  }
}