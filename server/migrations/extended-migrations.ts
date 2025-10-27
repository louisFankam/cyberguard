import { Migration } from './index';

export const extendedMigrations: Migration[] = [
  {
    version: '005',
    name: 'create_admin_logs_table',
    up: `
      CREATE TABLE IF NOT EXISTS admin_logs (
        id VARCHAR(255) PRIMARY KEY,
        admin_id VARCHAR(255) NOT NULL,
        action VARCHAR(100) NOT NULL,
        target_id VARCHAR(255),
        target_type VARCHAR(50),
        details JSON,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_admin_id (admin_id),
        INDEX idx_action (action),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
    down: 'DROP TABLE IF EXISTS admin_logs;'
  },
  {
    version: '006',
    name: 'create_user_settings_table',
    up: `
      CREATE TABLE IF NOT EXISTS user_settings (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        language VARCHAR(10) DEFAULT 'fr',
        theme VARCHAR(20) DEFAULT 'light',
        notifications_enabled BOOLEAN DEFAULT TRUE,
        email_notifications BOOLEAN DEFAULT TRUE,
        auto_report_generation BOOLEAN DEFAULT FALSE,
        date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY',
        compact_mode BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_settings (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
    down: 'DROP TABLE IF EXISTS user_settings;'
  },
  {
    version: '007',
    name: 'create_admin_config_table',
    up: `
      CREATE TABLE IF NOT EXISTS admin_config (
        id VARCHAR(255) PRIMARY KEY,
        \`key\` VARCHAR(100) NOT NULL UNIQUE,
        value TEXT NOT NULL,
        type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
        category VARCHAR(50) NOT NULL,
        description TEXT,
        updated_by VARCHAR(255),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_key (\`key\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
    down: 'DROP TABLE IF EXISTS admin_config;'
  },
  {
    version: '008',
    name: 'create_system_metrics_table',
    up: `
      CREATE TABLE IF NOT EXISTS system_metrics (
        id VARCHAR(255) PRIMARY KEY,
        metric_type VARCHAR(50) NOT NULL,
        value DECIMAL(10,2) NOT NULL,
        unit VARCHAR(20),
        response_time INT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_metric_type (metric_type),
        INDEX idx_timestamp (timestamp)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
    down: 'DROP TABLE IF EXISTS system_metrics;'
  },
  {
    version: '009',
    name: 'create_subscription_plans_table',
    up: `
      CREATE TABLE IF NOT EXISTS subscription_plans (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        price DECIMAL(10,2) NOT NULL,
        scan_quota INT NOT NULL DEFAULT 10,
        features JSON,
        stripe_price_id VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
    down: 'DROP TABLE IF EXISTS subscription_plans;'
  },
  {
    version: '010',
    name: 'create_owasp_vulnerabilities_table',
    up: `
      CREATE TABLE IF NOT EXISTS owasp_vulnerabilities (
        id VARCHAR(255) PRIMARY KEY,
        owasp_id VARCHAR(10) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        severity ENUM('critical', 'high', 'medium', 'low', 'info') DEFAULT 'medium',
        recommendations JSON,
        ref_links JSON,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_owasp_id (owasp_id),
        INDEX idx_severity (severity)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
    down: 'DROP TABLE IF EXISTS owasp_vulnerabilities;'
  }
];

export const extendedMigrationOrder = ['005', '006', '007', '008', '009', '010'];