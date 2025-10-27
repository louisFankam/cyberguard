# CyberGuard AI - Guide d'Installation

CyberGuard AI est une application complète de scanning de sécurité web avec interface moderne et notifications en temps réel.

## 🚀 Installation Rapide (Recommandé)

### Prérequis

- Node.js 18+
- MySQL 5.7+ ou 8.0+
- npm ou yarn
- Un terminal (bash, zsh, etc.)

### Installation Automatisée

1. **Clonez le dépôt**
   ```bash
   git clone <URL_DU_DEPOT>
   cd AIAssistantFrontend
   ```

2. **Lancez le script d'installation**
   ```bash
   ./setup.sh
   ```

3. **Suivez les instructions**
   - Le script va détecter/installer automatiquement MySQL
   - Il vous demandera les informations de connexion à la base de données
   - Il créera automatiquement toutes les tables nécessaires
   - Il installera toutes les dépendances

4. **Démarrez l'application**
   ```bash
   # Terminal 1 - Serveur backend
   npm run dev

   # Terminal 2 - Frontend
   cd client && npx vite --host 0.0.0.0 --port 5173
   ```

5. **Accédez à l'application**
   - Frontend: http://localhost:5173
   - API: http://localhost:3000

   **Compte administrateur par défaut:**
   - Email: `admin@cyberguard.ai`
   - Mot de passe: `admin123`

---

## 🔧 Installation Manuelle

### 1. Configuration de la Base de Données

Créez une base de données MySQL :
```sql
CREATE DATABASE cyberguard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configuration de l'Application

Créez un fichier `.env` à la racine du projet :
```env
# Base de données
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=cyberguard

# Serveur
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Application
APP_NAME=CyberGuard AI
APP_URL=http://localhost:3000
```

### 3. Installation des Dépendances

```bash
# Dépendances du serveur
npm install

# Dépendances du client
cd client
npm install
cd ..
```

### 4. Migration de la Base de Données

Le système de migration automatique va créer toutes les tables nécessaires au premier démarrage.

### 5. Démarrage

```bash
# Terminal 1 - Backend
npm run dev

# Terminal 2 - Frontend
cd client && npx vite --host 0.0.0.0 --port 5173
```

---

## 📋 Structure du Projet

```
AIAssistantFrontend/
├── server/                    # Backend Express/TypeScript
│   ├── migrations/           # Fichiers de migration SQL
│   ├── services/            # Services métier
│   ├── storage.ts           # Gestion de la base de données
│   └── index.ts             # Point d'entrée du serveur
├── client/                   # Frontend React/Vite
│   ├── src/
│   │   ├── components/      # Composants React
│   │   ├── pages/          # Pages de l'application
│   │   └── hooks/          # Hooks personnalisés
│   └── package.json
├── .env                     # Configuration (créé par setup.sh)
├── setup.sh                 # Script d'installation automatisée
└── README-INSTALLATION.md   # Ce fichier
```

---

## 🗄️ Système de Migration

L'application utilise un système de migration automatique qui :
- Crée toutes les tables nécessaires au premier lancement
- Suivi des migrations exécutées dans `migration_history`
- Possibilité d'ajouter de nouvelles migrations facilement

### Tables créées automatiquement :
- `users` - Utilisateurs et authentification
- `scans` - Scans de sécurité
- `admin_logs` - Logs d'administration
- `user_settings` - Préférences utilisateur
- `admin_config` - Configuration de l'application
- `system_metrics` - Métriques système
- `subscription_plans` - Plans d'abonnement
- `owasp_vulnerabilities` - Base de données OWASP

---

## 🔒 Fonctionnalités de Sécurité

- **Hashage des mots de passe** avec bcrypt (salt rounds = 10)
- **JWT** pour l'authentification
- **Protection contre les injections SQL** avec requêtes préparées
- **Notifications** de succès/erreur pour l'authentification
- **Système de logs** pour l'administration

---

## 🚨 Dépannage

### Problèmes Communs

**1. Erreur de connexion MySQL**
```bash
# Vérifiez que MySQL est démarré
sudo systemctl status mysql

# Démarrez MySQL si nécessaire
sudo systemctl start mysql
```

**2. Erreur EADDRINUSE (port déjà utilisé)**
```bash
# Tuez les processus utilisant les ports
sudo lsof -ti :3000 | xargs kill -9
sudo lsof -ti :5173 | xargs kill -9
```

**3. Problèmes de permissions**
```bash
# Rendez le script exécutable
chmod +x setup.sh

# Créez les répertoires nécessaires
mkdir -p sessions logs uploads
```

**4. Nettoyage complet**
```bash
# Supprimez node_modules et réinstallez
rm -rf node_modules client/node_modules package-lock.json client/package-lock.json
npm install
cd client && npm install && cd ..
```

---

## 🎯 Utilisation

1. **Créez un compte** ou connectez-vous avec l'admin par défaut
2. **Lancez un scan** en entrant l'URL à analyser
3. **Suivez la progression** en temps réel
4. **Consultez les résultats** avec les recommandations de sécurité

---

## 📞 Support

Si vous rencontrez des problèmes :
1. Vérifiez les logs dans le terminal
2. Consultez la section dépannage ci-dessus
3. Assurez-vous que toutes les prérequis sont installés

---

## 🔄 Mises à Jour

Pour mettre à jour l'application :
1. Téléchargez la nouvelle version
2. Lancez `npm install` pour mettre à jour les dépendances
3. Redémarrez les serveurs
4. Les migrations automatiques s'exécuteront si nécessaire

**L'application est maintenant prête à l'emploi ! 🎉**