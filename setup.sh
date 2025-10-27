#!/bin/bash

# CyberGuard AI - Script d'installation automatique
# Ce script configure toute l'application pour un premier lancement

set -e  # Arrête le script si une commande échoue

echo "🚀 Démarrage de l'installation de CyberGuard AI..."
echo "=================================================="

# Couleurs pour une meilleure lisibilité
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonctions d'affichage
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    print_error "Node.js n'est pas installé. Veuillez installer Node.js 18+ d'abord."
    echo "Visitez: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js version 18+ est requis. Version actuelle: $(node -v)"
    exit 1
fi

print_success "Node.js $(node -v) détecté"

# Vérifier si npm est installé
if ! command -v npm &> /dev/null; then
    print_error "npm n'est pas installé."
    exit 1
fi

print_success "npm $(npm -v) détecté"

# Vérifier si MySQL est installé et en cours d'exécution
if ! command -v mysql &> /dev/null; then
    print_warning "MySQL n'est pas détecté dans le PATH."
    print_info "Installation de MySQL..."

    # Détecter le gestionnaire de paquets
    if command -v apt-get &> /dev/null; then
        sudo apt-get update
        sudo apt-get install -y mysql-server
    elif command -v yum &> /dev/null; then
        sudo yum install -y mysql-server
    elif command -v dnf &> /dev/null; then
        sudo dnf install -y mysql-server
    else
        print_error "Impossible d'installer MySQL automatiquement. Veuillez installer MySQL manuellement."
        exit 1
    fi

    # Démarrer MySQL
    sudo systemctl start mysql
    sudo systemctl enable mysql

    print_success "MySQL installé et démarré"
else
    print_success "MySQL détecté"
fi

# Vérifier si MySQL est en cours d'exécution
if ! pgrep mysqld > /dev/null; then
    print_warning "MySQL n'est pas en cours d'exécution. Tentative de démarrage..."
    sudo systemctl start mysql || sudo service mysql start
    sleep 3

    if ! pgrep mysqld > /dev/null; then
        print_error "Impossible de démarrer MySQL. Veuillez vérifier l'installation."
        exit 1
    fi

    print_success "MySQL démarré"
fi

# Demander les informations de configuration de la base de données
echo ""
print_info "Configuration de la base de données..."
echo "Appuyez sur Entrée pour utiliser les valeurs par défaut."

read -p "Hôte de la base de données (localhost): " DB_HOST
DB_HOST=${DB_HOST:-localhost}

read -p "Utilisateur de la base de données (root): " DB_USER
DB_USER=${DB_USER:-root}

read -s -p "Mot de passe de la base de données (vide): " DB_PASSWORD
echo ""

read -p "Nom de la base de données (cyberguard): " DB_NAME
DB_NAME=${DB_NAME:-cyberguard}

# Créer le fichier .env
echo ""
print_info "Création du fichier de configuration (.env)..."

cat > .env << EOF
# Configuration de la base de données
DB_HOST=${DB_HOST}
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=${DB_NAME}

# Configuration du serveur
PORT=3000
NODE_ENV=development

# Configuration JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-$(date +%s)

# Configuration de l'application
APP_NAME=CyberGuard AI
APP_URL=http://localhost:3000

# Configuration de l'email (optionnel)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=noreply@cyberguard.ai

# Configuration Claude API (optionnel)
CLAUDE_API_KEY=

# Autres configurations
ENABLE_EMAIL_NOTIFICATIONS=false
ENABLE_PDF_REPORTS=true
MAX_CONCURRENT_SCANS=5
SCAN_TIMEOUT_SECONDS=300
EOF

print_success "Fichier .env créé"

# Tester la connexion à la base de données
echo ""
print_info "Test de la connexion à la base de données..."

if ! mysql -h"${DB_HOST}" -u"${DB_USER}" -p"${DB_PASSWORD}" -e "SELECT 1;" &> /dev/null; then
    print_error "Impossible de se connecter à la base de données avec les informations fournies."
    echo "Veuillez vérifier les informations suivantes :"
    echo "  - Hôte: ${DB_HOST}"
    echo "  - Utilisateur: ${DB_USER}"
    echo "  - Base de données: ${DB_NAME}"
    echo "  - MySQL est-il en cours d'exécution ?"
    exit 1
fi

print_success "Connexion à la base de données réussie"

# Créer la base de données si elle n'existe pas
echo ""
print_info "Création de la base de données..."

mysql -h"${DB_HOST}" -u"${DB_USER}" -p"${DB_PASSWORD}" -e "CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>/dev/null || {
    print_error "Impossible de créer la base de données '${DB_NAME}'. Vérifiez les permissions."
    exit 1
}

print_success "Base de données '${DB_NAME}' créée ou vérifiée"

# Installer les dépendances npm
echo ""
print_info "Installation des dépendances du serveur..."

if [ ! -f "package.json" ]; then
    print_error "package.json non trouvé. Êtes-vous dans le bon répertoire ?"
    exit 1
fi

npm install

print_success "Dépendances du serveur installées"

# Installer les dépendances du client si nécessaire
if [ -d "client" ] && [ -f "client/package.json" ]; then
    print_info "Installation des dépendances du client..."
    cd client
    npm install
    cd ..
    print_success "Dépendances du client installées"
fi

# Créer les répertoires nécessaires
echo ""
print_info "Création des répertoires nécessaires..."

mkdir -p sessions
mkdir -p logs
mkdir -p uploads

print_success "Répertoires créés"

# Exécuter les migrations
echo ""
print_info "Exécution des migrations de la base de données..."

npx tsx server/test-migrations.ts 2>/dev/null || {
    print_error "Les migrations ont échoué. Vérifiez les erreurs ci-dessus."
    exit 1
}

print_success "Migrations terminées avec succès"

# Afficher les instructions finales
echo ""
echo "=================================================="
print_success "Installation terminée avec succès !"
echo "=================================================="
echo ""
print_info "Pour démarrer l'application :"
echo ""
echo "1. Démarrez le serveur backend :"
echo "   ${YELLOW}npm run dev${NC}"
echo ""
echo "2. Dans un autre terminal, démarrez le frontend :"
echo "   ${YELLOW}cd client && npx vite --host 0.0.0.0 --port 5173${NC}"
echo ""
echo "3. Accédez à l'application :"
echo "   ${BLUE}Frontend: http://localhost:5173${NC}"
echo "   ${BLUE}Backend API: http://localhost:3000${NC}"
echo ""
echo "Utilisateur par défaut :"
echo "  ${BLUE}Email: admin@cyberguard.ai${NC}"
echo "  ${BLUE}Mot de passe: admin123${NC}"
echo ""
print_warning "Pensez à changer le mot de passe administrateur après la première connexion !"
echo ""
print_info "Fichiers de configuration :"
echo "  - Configuration: .env"
echo "  - Base de données: ${DB_NAME}"
echo "  - Logs: ./logs/"
echo "  - Sessions: ./sessions/"
echo ""
print_success "L'application est prête à l'emploi ! 🎉"