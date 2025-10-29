/**
 * Test pour valider les améliorations du prompt et du parsing
 */

// Simule les réponses que Claude pourrait donner avec le nouveau prompt
const mockClaudeResponses = [
  // Cas 1: JSON pur (format idéal)
  {
    name: "Pure JSON",
    content: `{"structured_response":{"scan_results":[{"vulnerability_type":"A01: Broken Access Control","status":"failed","structured_data":{"confidence":0.85,"description":"Test d'accès non autorisé réussi","evidence":["Réponse 200 sur endpoint protégé","Absence de token d'authentification"],"recommendations":["Implémenter l'authentification JWT","Ajouter des middlewares de sécurité"],"technical_details":{"test_method":"Requête directe sans authentification","affected_components":["/api/admin"],"remediation_complexity":"medium","cwe_id":"CWE-287","cvss_score":8.1},"severity":"high"}}]}}`
  },

  // Cas 2: Code block avec saut de ligne (format correct)
  {
    name: "Proper code block",
    content: `\`\`\`json
{"structured_response":{"scan_results":[{"vulnerability_type":"A01: Broken Access Control","status":"passed","structured_data":{"confidence":0.90,"description":"Aucune vulnérabilité détectée","evidence":["Authentification correctement implémentée"],"recommendations":["Maintenir les mesures de sécurité actuelles"],"technical_details":{"test_method":"Test d'accès avec authentification","affected_components":["/protected"],"remediation_complexity":"low","cwe_id":"CWE-287","cvss_score":2.0},"severity":"low"}}]}}
\`\`\``
  },

  // Cas 3: Code block sans saut de ligne (le problème courant)
  {
    name: "Malformed code block",
    content: `\`\`\`json{"structured_response":{"scan_results":[{"vulnerability_type":"A01: Broken Access Control","status":"failed","structured_data":{"confidence":0.75,"description":"Faille d'accès identifiée","evidence":["Accès admin sans authentification"],"recommendations":["Sécuriser les endpoints administratifs"],"technical_details":{"test_method":"Requête sur /admin sans token","affected_components":["/admin"],"remediation_complexity":"high","cwe_id":"CWE-287","cvss_score":9.0},"severity":"critical"}}]}}\`\`\``
  },

  // Cas 4: JSON partiel
  {
    name: "Partial JSON",
    content: `Voici les résultats: "structured_response":{"scan_results":[{"vulnerability_type":"A01: Broken Access Control","status":"failed","structured_data":{"confidence":0.80,"description":"Vulnérabilité détectée","evidence":["Test positif"],"recommendations":["Corriger l'authentification"],"technical_details":{"test_method":"Test direct","affected_components":["/api"],"remediation_complexity":"medium","cwe_id":"CWE-287","cvss_score":7.5},"severity":"high"}}]}} Fin du rapport.`
  },

  // Cas 5: JSON entre guillemets
  {
    name: "Quoted JSON",
    content: `Le résultat est: "{\\"structured_response\\":{\\"scan_results\\":[{\\"vulnerability_type\\":\\"A01: Broken Access Control\\",\\"status\\":\\"passed\\",\\"structured_data\\":{\\"confidence\\":0.95,\\"description\\":\\"Sécurité correcte\\",\\"evidence\\":[\\"Protection efficace\\"],\\"recommendations\\":[\\"Maintenir les standards\\"],\\"technical_details\\":{\\"test_method\\":\\"Test complet\\",\\"affected_components\\":[\\"/\\"],\\"remediation_complexity\\":\\"low\\",\\"cwe_id\\":\\"CWE-287\\",\\"cvss_score\\":1.0},\\"severity\\":\\"low\\"}}]}}"`
  }
];

// Simulation des patterns de parsing améliorés
const jsonPatterns = [
  // Pattern 1: JSON pur
  {
    pattern: /^\s*(\{[\s\S]*\})\s*$/,
    name: "pure JSON"
  },
  // Pattern 2: Code block correct
  {
    pattern: /```json\s*\n(\{[\s\S]*?\})\s*\n```/,
    name: "proper code block"
  },
  // Pattern 3: Code block malformé (le problème courant)
  {
    pattern: /```json\s*(\{[\s\S]*?\})\s*```/,
    name: "malformed code block"
  },
  // Pattern 4: JSON partiel
  {
    pattern: /"structured_response":\s*(\{[\s\S]*?\})/,
    name: "partial JSON"
  },
  // Pattern 5: Premier objet JSON
  {
    pattern: /(\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})/,
    name: "first JSON object"
  },
  // Pattern 6: JSON entre guillemets
  {
    pattern: /"(\{[^"]*(?:\{[^"]*\}[^"]*)*\})"/,
    name: "quoted JSON"
  }
];

// Fonction de nettoyage du JSON améliorée
function cleanExtractedJson(jsonString) {
  return jsonString
    // Remplacer les guillemets simples par des guillemets doubles
    .replace(/(\w+)\s*:\s*'([^']*)'/g, '$1: "$2"')
    // Gérer les guillemets doubles mal échappés dans les chaînes
    .replace(/"\s*:\s*"([^"]*)(")/g, '": "$1$2')
    // Corriger les guillemets doubles cassés
    .replace(/"([^"]*)"([^":,}\]])/g, '"$1"$2')
    // Nettoyer les espaces excessifs
    .replace(/\s+/g, ' ')
    // Nettoyer les virgules en fin d'objet/tableau
    .replace(/,(\s*[}\]])/g, '$1')
    // Échapper les caractères spéciaux non échappés dans les valeurs
    .replace(/(\w+):\s*([^",{}\[\]\s]+)(?=\s*[,\}])/g, (match, key, value) => {
      // Échapper les guillemets internes non échappés
      const escapedValue = value.replace(/"/g, '\\"');
      return `${key}: "${escapedValue}"`;
    })
    .trim();
}

// Fonction de parsing améliorée
function attemptJsonExtraction(content) {
  console.log(`🔧 Attempting JSON extraction from content length: ${content.length}`);

  for (const { pattern, name } of jsonPatterns) {
    try {
      const match = content.match(pattern);
      if (match) {
        let extractedJson = match[1] || match[0];
        extractedJson = cleanExtractedJson(extractedJson);

        console.log(`🔍 Trying ${name} pattern`);
        console.log(`🧪 Extracted JSON preview: ${extractedJson.substring(0, 100)}...`);

        const parsed = JSON.parse(extractedJson);
        console.log(`✅ JSON extraction successful using ${name} pattern`);
        return { success: true, method: name, data: parsed };
      }
    } catch (error) {
      console.warn(`⚠️ ${name} pattern extraction failed: ${error.message}`);
      continue;
    }
  }

  console.log(`❌ No pattern matched`);
  return { success: false, method: null, data: null };
}

// Test de tous les cas
function runPromptImprovementTests() {
  console.log('🚀 Test des améliorations du prompt et parsing...\n');

  let totalTests = mockClaudeResponses.length;
  let passedTests = 0;

  mockClaudeResponses.forEach((testCase, index) => {
    console.log(`\n🧪 Test ${index + 1}: ${testCase.name}`);
    console.log('='.repeat(50));

    const result = attemptJsonExtraction(testCase.content);

    if (result.success) {
      passedTests++;
      console.log(`✅ Test passé avec la méthode: ${result.method}`);

      // Validation de la structure
      if (result.data.structured_response && result.data.structured_response.scan_results) {
        const scanResults = result.data.structured_response.scan_results;
        console.log(`📊 Nombre de résultats: ${scanResults.length}`);
        scanResults.forEach((scanResult, i) => {
          console.log(`   - ${i + 1}. ${scanResult.vulnerability_type}: ${scanResult.status} (${scanResult.structured_data?.severity || 'N/A'})`);
        });
      }
    } else {
      console.log(`❌ Test échoué`);
    }
  });

  // Rapport final
  console.log('\n' + '='.repeat(60));
  console.log('📊 RAPPORT DES TESTS D\'AMÉLIORATION');
  console.log('='.repeat(60));
  console.log(`Total tests: ${totalTests}`);
  console.log(`✅ Réussis: ${passedTests}`);
  console.log(`❌ Échoués: ${totalTests - passedTests}`);
  console.log(`📈 Taux de réussite: ${Math.round((passedTests / totalTests) * 100)}%`);
  console.log('='.repeat(60));

  if (passedTests === totalTests) {
    console.log('\n🎉 EXCELLENT !');
    console.log('✅ Tous les formats de réponse Claude sont maintenant supportés');
    console.log('✅ Le nouveau prompt devrait résoudre les problèmes de parsing');
    console.log('✅ Les patterns améliorés gèrent tous les cas courants');
  } else {
    console.log(`\n⚠️ ${totalTests - passedTests} test(s) échoué(s)`);
    console.log('Des améliorations supplémentaires peuvent être nécessaires');
  }
}

// Exécuter les tests
runPromptImprovementTests();