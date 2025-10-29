/**
 * Tests de validation pour le service Claude Enhanced
 * Vérifie que le parsing, le calcul de score et la gestion d'erreur fonctionnent correctement
 */

import { enhancedClaudeService } from '../services/claude-enhanced';

interface TestResult {
  testName: string;
  passed: boolean;
  message: string;
  duration: number;
}

class ValidationTests {
  private results: TestResult[] = [];

  private async runTest(testName: string, testFunction: () => Promise<void>): Promise<void> {
    const startTime = Date.now();
    try {
      await testFunction();
      const duration = Date.now() - startTime;
      this.results.push({
        testName,
        passed: true,
        message: '✅ Test passé avec succès',
        duration
      });
      console.log(`✅ ${testName}: PASSED (${duration}ms)`);
    } catch (error: any) {
      const duration = Date.now() - startTime;
      this.results.push({
        testName,
        passed: false,
        message: `❌ Échec: ${error.message}`,
        duration
      });
      console.error(`❌ ${testName}: FAILED (${duration}ms) - ${error.message}`);
    }
  }

  // Test 1: Validation du parsing JSON avec différents formats
  async testJsonParsing() {
    await this.runTest('JSON Parsing Validation', async () => {
      // Test JSON valide
      const validJson = JSON.stringify({
        structured_response: {
          scan_results: [{
            vulnerability_type: 'A01',
            status: 'passed',
            structured_data: {
              description: 'Test description',
              severity: 'low',
              confidence: 0.9
            }
          }]
        }
      });

      const parsed = enhancedClaudeService['validateAndParseResponse'](validJson);
      if (!parsed || !parsed.structured_response || !parsed.structured_response.scan_results) {
        throw new Error('Échec du parsing JSON valide');
      }

      // Test JSON dans code block
      const codeBlockJson = `\`\`\`json
${validJson}
\`\`\``;

      const parsedCodeBlock = enhancedClaudeService['validateAndParseResponse'](codeBlockJson);
      if (!parsedCodeBlock || !parsedCodeBlock.structured_response) {
        throw new Error('Échec du parsing JSON dans code block');
      }

      // Test JSON invalide (doit lever une erreur)
      try {
        enhancedClaudeService['validateAndParseResponse']('invalid json');
        throw new Error('Devrait lever une erreur pour JSON invalide');
      } catch (error) {
        // C'est normal de lever une erreur ici
      }
    });
  }

  // Test 2: Validation du calcul de score déterministe
  async testScoreCalculation() {
    await this.runTest('Deterministic Score Calculation', async () => {
      // Données de test fixes
      const fixedResults = [{
        vulnerability_type: 'A01',
        status: 'failed',
        structured_data: {
          description: 'Test vulnérabilité',
          severity: 'critical',
          confidence: 0.9
        }
      }, {
        vulnerability_type: 'A02',
        status: 'passed',
        structured_data: {
          description: 'Test passed',
          severity: 'low',
          confidence: 0.8
        }
      }];

      // Calculer le score plusieurs fois - devrait être identique
      const score1 = enhancedClaudeService['calculateSecurityScore'](fixedResults);
      const score2 = enhancedClaudeService['calculateSecurityScore'](fixedResults);
      const score3 = enhancedClaudeService['calculateSecurityScore'](fixedResults);

      if (score1.score !== score2.score || score2.score !== score3.score) {
        throw new Error(`Scores non déterministes: ${score1.score}, ${score2.score}, ${score3.score}`);
      }

      // Score attendu: 100 - 25 (critical) = 75
      const expectedScore = 75;
      if (score1.score !== expectedScore) {
        throw new Error(`Score attendu ${expectedScore}, obtenu ${score1.score}`);
      }

      console.log(`📊 Score test: ${score1.score} (attendu: ${expectedScore})`);
    });
  }

  // Test 3: Validation de la gestion d'erreur
  async testErrorHandling() {
    await this.runTest('Error Handling Validation', async () => {
      // Test avec réponse vide
      try {
        enhancedClaudeService['validateAndParseResponse']('');
        throw new Error('Devrait lever une erreur pour réponse vide');
      } catch (error) {
        if (!error.message.includes('Échec du parsing')) {
          throw new Error('Message d\'erreur incorrect pour réponse vide');
        }
      }

      // Test avec structure invalide
      try {
        enhancedClaudeService['validateAndParseResponse']('{"invalid": "structure"}');
        throw new Error('Devrait lever une erreur pour structure invalide');
      } catch (error) {
        if (!error.message.includes('structured_response')) {
          throw new Error('Message d\'erreur incorrect pour structure invalide');
        }
      }

      // Test avec scan_results vide
      try {
        enhancedClaudeService['validateAndParseResponse']('{"structured_response": {"scan_results": []}}');
        throw new Error('Devrait lever une erreur pour scan_results vide');
      } catch (error) {
        if (!error.message.includes('tableau vide')) {
          throw new Error('Message d\'erreur incorrect pour scan_results vide');
        }
      }
    });
  }

  // Test 4: Validation de la structure des réponses
  async testResponseStructureValidation() {
    await this.runTest('Response Structure Validation', async () => {
      // Test structure valide
      const validResponse = {
        structured_response: {
          scan_results: [{
            vulnerability_type: 'A01',
            status: 'passed',
            structured_data: {
              description: 'Test',
              severity: 'low'
            }
          }]
        }
      };

      try {
        enhancedClaudeService['validateResponseStructure'](validResponse);
      } catch (error) {
        throw new Error(`Structure valide rejetée: ${error.message}`);
      }

      // Test structure invalide (manque vulnerability_type)
      const invalidResponse = {
        structured_response: {
          scan_results: [{
            status: 'passed',
            structured_data: {
              description: 'Test',
              severity: 'low'
            }
          }]
        }
      };

      try {
        enhancedClaudeService['validateResponseStructure'](invalidResponse);
        throw new Error('Devrait lever une erreur pour structure invalide');
      } catch (error) {
        if (!error.message.includes('vulnerability_type manquant')) {
          throw new Error('Message d\'erreur incorrect pour structure invalide');
        }
      }
    });
  }

  // Test 5: Validation du nettoyage de contenu
  async testContentSanitization() {
    await this.runTest('Content Sanitization', async () => {
      const dirtyContent = '{\n\t"test": "value\\r\\n\\t\\b\\f"\n}';
      const sanitized = enhancedClaudeService['sanitizeResponseContent'](dirtyContent);

      // Vérifier que les caractères de contrôle sont échappés
      if (sanitized.includes('\n') || sanitized.includes('\t')) {
        throw new Error('Le nettoyage n\'a pas échappé les caractères de contrôle');
      }

      // Vérifier que le JSON est toujours valide après nettoyage
      const parsed = JSON.parse(sanitized);
      if (parsed.test !== 'value') {
        throw new Error('Le nettoyage a corrompu les données');
      }
    });
  }

  // Test 6: Validation de l'extraction JSON
  async testJsonExtraction() {
    await this.runTest('JSON Extraction Patterns', async () => {
      const validJson = JSON.stringify({
        structured_response: {
          scan_results: [{
            vulnerability_type: 'A01',
            status: 'passed'
          }]
        }
      });

      const testCases = [
        { name: 'JSON dans code block', content: `\`\`\`json\n${validJson}\n\`\`\`` },
        { name: 'JSON partiel', content: `"structured_response": ${validJson}` },
        { name: 'JSON brut', content: validJson }
      ];

      for (const testCase of testCases) {
        const result = enhancedClaudeService['attemptJsonExtraction'](testCase.content);
        if (!result) {
          throw new Error(`Extraction échouée pour: ${testCase.name}`);
        }
        if (!result.structured_response || !result.structured_response.scan_results) {
          throw new Error(`Structure invalide après extraction pour: ${testCase.name}`);
        }
      }
    });
  }

  // Exécuter tous les tests
  async runAllTests(): Promise<void> {
    console.log('🚀 Démarrage des tests de validation...\n');

    await this.testJsonParsing();
    await this.testScoreCalculation();
    await this.testErrorHandling();
    await this.testResponseStructureValidation();
    await this.testContentSanitization();
    await this.testJsonExtraction();

    this.generateReport();
  }

  // Générer le rapport de test
  private generateReport(): void {
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.passed).length;
    const failedTests = totalTests - passedTests;
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);

    console.log('\n' + '='.repeat(60));
    console.log('📊 RAPPORT DE TESTS');
    console.log('='.repeat(60));
    console.log(`Total tests: ${totalTests}`);
    console.log(`✅ Réussis: ${passedTests}`);
    console.log(`❌ Échoués: ${failedTests}`);
    console.log(`⏱️  Durée totale: ${totalDuration}ms`);
    console.log(`📈 Taux de réussite: ${Math.round((passedTests / totalTests) * 100)}%`);
    console.log('='.repeat(60));

    if (failedTests > 0) {
      console.log('\n❌ Tests échoués:');
      this.results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.testName}: ${r.message}`);
      });
    }

    console.log('\n🎯 Validation terminée!');
  }
}

// Exporter pour utilisation
export const validationTests = new ValidationTests();

// Exécuter les tests si ce fichier est appelé directement
if (require.main === module) {
  validationTests.runAllTests().catch(console.error);
}