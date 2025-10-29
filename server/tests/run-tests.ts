#!/usr/bin/env tsx

/**
 * Script d'exécution des tests de validation
 */

import { validationTests } from './validation.test';

async function main() {
  console.log('🔧 Lancement des tests de validation du système Claude Enhanced...\n');

  try {
    await validationTests.runAllTests();
    console.log('\n✅ Tous les tests terminés avec succès!');
    process.exit(0);
  } catch (error) {
    console.error('\n💥 Erreur lors de l\'exécution des tests:', error);
    process.exit(1);
  }
}

main();