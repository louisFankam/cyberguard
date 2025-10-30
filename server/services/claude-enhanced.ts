import { owaspVulnerabilities } from "@shared/schema";
import { config } from "dotenv";
import { resolve } from "path";

// Charger les variables d'environnement
config({ path: resolve(process.cwd(), ".env") });

interface ClaudeScanResult {
  vulnerability_type: string;
  status: "passed" | "failed";
  structured_data: {
    confidence: number;
    description: string;
    evidence: string[];
    recommendations?: string[];
    technical_details?: any;
    severity?: "low" | "medium" | "high" | "critical";
  };
}

interface ClaudeResponse {
  structured_response: {
    scan_results: ClaudeScanResult[];
  };
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffFactor: number;
  retryableErrors: string[];
}

export class EnhancedClaudeService {
  private apiKey: string;
  private apiUrl: string;
  private retryConfig: RetryConfig;

  constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY || "";
    this.apiUrl = process.env.CLAUDE_API_URL || "https://api.z.ai/api/anthropic/v1/messages";

    // Configuration du retry exponentiel
    this.retryConfig = {
      maxRetries: 3,
      baseDelay: 1000, // 1 seconde
      maxDelay: 30000, // 30 secondes max
      backoffFactor: 2,
      retryableErrors: [
        'timeout',
        'ECONNRESET',
        'ETIMEDOUT',
        'ENOTFOUND',
        'ECONNREFUSED',
        'rate limit',
        'too many requests',
        'temporary failure'
      ]
    };

    if (!this.apiKey) {
      console.warn("CLAUDE_API_KEY environment variable not found, using fallback");
    }
  }

  /**
   * Calcule le délai de retry avec backoff exponentiel
   */
  private calculateRetryDelay(attempt: number): number {
    const delay = this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffFactor, attempt - 1);
    const jitter = Math.random() * 0.1 * delay; // Ajout de jitter pour éviter la thundering herd
    return Math.min(delay + jitter, this.retryConfig.maxDelay);
  }

  /**
   * Vérifie si une erreur est retryable
   */
  private isRetryableError(error: any): boolean {
    const errorMessage = error?.message?.toLowerCase() || '';
    return this.retryConfig.retryableErrors.some(retryableError =>
      errorMessage.includes(retryableError)
    );
  }

  /**
   * Validation robuste de la réponse JSON avec gestion d'erreur détaillée
   */
  private validateAndParseResponse(content: string): ClaudeResponse {
    console.log(`🔍 Parsing Claude response (${content.length} characters)`);

    try {
      // Nettoyer et valider le contenu
      const cleanContent = this.sanitizeResponseContent(content);
      console.log(`🧹 Content sanitized successfully`);

      // Essayer de parser directement
      let claudeResponse = JSON.parse(cleanContent);
      console.log(`✅ Direct JSON parsing successful`);

      // Validation structurelle stricte
      this.validateResponseStructure(claudeResponse);
      console.log(`✅ Response structure validation passed`);

      return claudeResponse;

    } catch (parseError: any) {
      console.error(`❌ JSON parsing failed: ${parseError.message}`);

      // Tentatives d'extraction avec patterns multiples
      const extractionResult = this.attemptJsonExtraction(content);
      if (extractionResult) {
        console.log(`✅ JSON extraction successful with fallback method`);
        return extractionResult;
      }

      // Si toutes les tentatives échouent, erreur détaillée
      const errorDetails = this.generateParsingErrorDetails(content, parseError);
      throw new Error(`Échec du parsing de la réponse Claude: ${errorDetails}`);
    }
  }

  /**
   * Nettoyage du contenu de la réponse
   */
  private sanitizeResponseContent(content: string): string {
    return content
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Supprimer les caractères de contrôle
      .replace(/\\n/g, '\\\\n') // Échapper les newlines
      .replace(/\\t/g, '\\\\t') // Échapper les tabs
      .replace(/\\r/g, '\\\\r') // Échapper les retours chariot
      .replace(/\\b/g, '\\\\b') // Échapper les backspaces
      .replace(/\\f/g, '\\\\f') // Échapper les form feeds
      .trim();
  }

  /**
   * Validation stricte de la structure de la réponse
   */
  private validateResponseStructure(response: any): void {
    if (!response) {
      throw new Error("Réponse vide ou nulle");
    }

    if (!response.structured_response) {
      throw new Error("Structure manquante: structured_response");
    }

    if (!response.structured_response.scan_results) {
      throw new Error("Résultats de scan manquants: scan_results");
    }

    if (!Array.isArray(response.structured_response.scan_results)) {
      throw new Error("scan_results n'est pas un tableau");
    }

    if (response.structured_response.scan_results.length === 0) {
      throw new Error("scan_results est un tableau vide");
    }

    // Validation individuelle des résultats
    response.structured_response.scan_results.forEach((result: any, index: number) => {
      if (!result.vulnerability_type) {
        throw new Error(`Résultat ${index}: vulnerability_type manquant`);
      }
      if (!result.status) {
        throw new Error(`Résultat ${index}: status manquant`);
      }
    });
  }

  /**
   * Tentatives d'extraction JSON avec patterns améliorés
   */
  private attemptJsonExtraction(content: string): ClaudeResponse | null {
    console.log(`🔧 Attempting JSON extraction from content length: ${content.length}`);

    const jsonPatterns = [
      // Pattern 1: JSON pur (commence par {)
      {
        pattern: /^\s*(\{[\s\S]*\})\s*$/,
        name: "pure JSON",
        priority: 1
      },
      // Pattern 2: Code block avec format ```json\n{...}\n```
      {
        pattern: /```json\s*\n(\{[\s\S]*?\})\s*\n```/,
        name: "proper code block",
        priority: 2
      },
      // Pattern 3: Code block avec format ```json{...}\n``` (problème courant)
      {
        pattern: /```json\s*(\{[\s\S]*?\})\s*```/,
        name: "malformed code block",
        priority: 3
      },
      // Pattern 4: JSON partiel commençant par structured_response
      {
        pattern: /"structured_response":\s*(\{[\s\S]*?\})/,
        name: "partial JSON from structured_response",
        priority: 4
      },
      // Pattern 5: Premier objet JSON trouvé
      {
        pattern: /(\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})/,
        name: "first JSON object",
        priority: 5
      },
      // Pattern 6: JSON entre guillemets si Claude l'a échappé
      {
        pattern: /"(\{[^"]*(?:\{[^"]*\}[^"]*)*\})"/,
        name: "quoted JSON",
        priority: 6
      }
    ];

    // Trier par priorité
    jsonPatterns.sort((a, b) => a.priority - b.priority);

    for (const { pattern, name, priority } of jsonPatterns) {
      try {
        const match = content.match(pattern);
        if (match) {
          let extractedJson = match[1] || match[0];

          // Nettoyage supplémentaire du JSON extrait
          extractedJson = this.cleanExtractedJson(extractedJson);

          console.log(`🔍 Trying ${name} pattern (priority: ${priority})`);
          console.log(`🧪 Extracted JSON preview: ${extractedJson.substring(0, 100)}...`);

          const claudeResponse = JSON.parse(extractedJson);
          this.validateResponseStructure(claudeResponse);

          console.log(`✅ JSON extraction successful using ${name} pattern`);
          return claudeResponse;
        }
      } catch (error: any) {
        console.warn(`⚠️ ${name} pattern extraction failed: ${error.message}`);
        continue;
      }
    }

    // Si aucun pattern ne fonctionne, essayer une approche plus radicale
    console.log(`🚨 No pattern matched, trying aggressive extraction...`);
    return this.aggressiveJsonExtraction(content);
  }

  /**
   * Nettoyage du JSON extrait - version améliorée
   */
  private cleanExtractedJson(jsonString: string): string {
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

  /**
   * Extraction JSON agressive en dernier recours
   */
  private aggressiveJsonExtraction(content: string): ClaudeResponse | null {
    try {
      // Chercher toutes les accolades ouvrantes et fermantes
      const openBraces = [];
      const closeBraces = [];

      for (let i = 0; i < content.length; i++) {
        if (content[i] === '{') openBraces.push(i);
        if (content[i] === '}') closeBraces.push(i);
      }

      if (openBraces.length > 0 && closeBraces.length > 0) {
        // Prendre la première accolade ouvrante et la dernière fermante
        const start = openBraces[0];
        const end = closeBraces[closeBraces.length - 1];

        if (start < end) {
          const extractedJson = content.substring(start, end + 1);
          const cleanedJson = this.cleanExtractedJson(extractedJson);

          console.log(`🔧 Aggressive extraction: ${cleanedJson.substring(0, 100)}...`);

          const claudeResponse = JSON.parse(cleanedJson);
          this.validateResponseStructure(claudeResponse);

          console.log(`✅ Aggressive JSON extraction successful`);
          return claudeResponse;
        }
      }
    } catch (error: any) {
      console.warn(`⚠️ Aggressive extraction failed: ${error.message}`);
    }

    return null;
  }

  /**
   * Génération de détails d'erreur pour debugging
   */
  private generateParsingErrorDetails(content: string, originalError: any): string {
    const preview = content.substring(0, 200).replace(/\n/g, '\\n');
    const contentLength = content.length;

    const details = {
      originalError: originalError.message,
      contentLength,
      preview: `${preview}${contentLength > 200 ? '...' : ''}`,
      containsJson: content.includes('{') && content.includes('}'),
      containsCodeBlock: content.includes('```'),
      timestamp: new Date().toISOString()
    };

    return JSON.stringify(details, null, 2);
  }

  /**
   * Appel HTTP avec timeout configuré selon la complexité
   */
  private async makeApiCall(prompt: string, complexity: 'simple' | 'medium' | 'complex' = 'medium'): Promise<any> {
    const timeouts = {
      simple: 120000,  // 2 minutes
      medium: 300000, // 5 minutes
      complex: 600000  // 10 minutes
    };

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "User-Agent": "CyberGuard-AI/1.0"
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: complexity === 'complex' ? 6000 : 4000,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      }),
      signal: AbortSignal.timeout(timeouts[complexity])
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Méthode principale de scan avec retry intelligent
   */
  async scanWebsite(url: string, selectedVulnerabilities: string[]): Promise<ClaudeScanResult[]> {
    const prompt = this.buildScanPrompt(url, selectedVulnerabilities);

    // Déterminer la complexité basée sur le nombre de vulnérabilités
    const complexity = selectedVulnerabilities.length > 7 ? 'complex' :
                      selectedVulnerabilities.length > 4 ? 'medium' : 'simple';

    let lastError: any = null;

    for (let attempt = 1; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        console.log(`Claude API attempt ${attempt}/${this.retryConfig.maxRetries} for ${url} (complexity: ${complexity})`);

        const response = await this.makeApiCall(prompt, complexity);

        // Extraire et valider la réponse
        const content = response.content?.[0]?.text || "{}";
        const claudeResponse = this.validateAndParseResponse(content);

        // Valider les résultats
        const scanResults = claudeResponse.structured_response.scan_results;
        this.validateScanResults(scanResults, selectedVulnerabilities);

        console.log(`✅ Claude API successful on attempt ${attempt} for ${url}`);
        return scanResults;

      } catch (error: any) {
        lastError = error;
        console.error(`❌ Claude API attempt ${attempt} failed:`, error.message);

        // Si ce n'est pas la dernière tentative et que l'erreur est retryable
        if (attempt < this.retryConfig.maxRetries && this.isRetryableError(error)) {
          const delay = this.calculateRetryDelay(attempt);
          console.log(`⏳ Retrying in ${delay}ms...`);
          await this.sleep(delay);
          continue;
        }

        // Si dernière tentative ou erreur non retryable
        console.error(`💥 All retry attempts failed for ${url}`);
        break;
      }
    }

    // En cas d'échec total, lever une erreur au lieu de retourner des résultats aléatoires
    throw new Error(`Échec total de l'API Claude pour ${url}: ${lastError?.message || 'Erreur inconnue'}`);
  }

  /**
   * Validation des résultats de scan
   */
  private validateScanResults(results: ClaudeScanResult[], expectedVulnerabilities: string[]): void {
    if (!Array.isArray(results)) {
      throw new Error("Scan results must be an array");
    }

    const resultVulnIds = results.map(r => r.vulnerability_type);
    const missingVulnIds = expectedVulnerabilities.filter(vulnId =>
      !resultVulnIds.some(resultId => resultId.includes(vulnId))
    );

    if (missingVulnIds.length > 0) {
      console.warn(`Missing vulnerability results for: ${missingVulnIds.join(', ')}`);
    }
  }

  // Plus de résultats par défaut - les erreurs sont maintenant levées comme des exceptions

  /**
   * Fonction de sleep utilitaire
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Construction du prompt amélioré avec format JSON strict
   */
  private buildScanPrompt(url: string, selectedVulnerabilities: string[]): string {
    const vulnList = selectedVulnerabilities.map(vulnId => {
      const vuln = owaspVulnerabilities.find(v => v.id === vulnId);
      return vuln ? `${vulnId}: ${vuln.name} - ${vuln.description}` : vulnId;
    }).join('\n');

    return `Tu es un expert en cybersécurité spécialisé dans les tests OWASP Top 10 avec 15 ans d'expérience.

URL À ANALYSER: ${url}

VULNÉRABILITÉS À TESTER (${selectedVulnerabilities.length}):
${vulnList}

🔴 FORMAT DE RÉPONSE OBLIGATOIRE - RETOURNE UNIQUEMENT CE JSON EXACT:

{
  "structured_response": {
    "scan_results": [
      {
        "vulnerability_type": "A01: Broken Access Control",
        "status": "passed",
        "structured_data": {
          "confidence": 0.95,
          "description": "Description technique détaillée du test effectué",
          "evidence": ["preuve spécifique 1", "preuve spécifique 2"],
          "recommendations": ["action corrective 1", "action corrective 2"],
          "technical_details": {
            "test_method": "méthode de test utilisée",
            "affected_components": ["composants affectés"],
            "remediation_complexity": "low",
            "cwe_id": "CWE-XXX",
            "cvss_score": 7.5
          },
          "severity": "medium"
        }
      }
    ]
  }
}

🚨 INSTRUCTIONS CRITIQUES - À SUIVRE IMPÉRATIVEMENT:

1️⃣ FORMAT UNIQUEMENT JSON - AUCUN TEXTE AVANT OU APRÈS
2️⃣ PAS DE CODE BLOCKS (```json) - JSON PUR SEULEMENT
3️⃣ Commence TA RÉPONSE DIRECTEMENT PAR { et termine par }
4️⃣ Le status doit être EXACTEMENT "passed" ou "failed"
5️⃣ La severity doit être EXACTEMENT "low", "medium", "high", ou "critical"
6️⃣ Confidence doit être un nombre entre 0.1 et 1.0
7️⃣ Evidence et recommendations doivent être des tableaux de chaînes
8️⃣ Analyse CHAQUE vulnérabilité demandée individuellement
9️⃣ Fournis des preuves techniques réelles et spécifiques
10️⃣ Sois précis dans tes évaluations de sécurité

⚠️ ERREURS À ÉVITER:
- NE PAS ajouter "Voici le JSON:" ou d'autres introductions
- NE PAS utiliser de code blocks avec ```
- NE PAS ajouter de commentaires ou explications
- NE PAS formater le JSON sur plusieurs lignes de manière inconsistante

✅ EXEMPLE DE RÉPONSE CORRECTE:
{"structured_response":{"scan_results":[{"vulnerability_type":"A01: Broken Access Control","status":"failed","structured_data":{"confidence":0.85,"description":"Test d'accès non autorisé réussi","evidence":["Réponse 200 sur endpoint protégé","Absence de token d'authentification"],"recommendations":["Implémenter l'authentification JWT","Ajouter des middlewares de sécurité"],"technical_details":{"test_method":"Requête directe sans authentification","affected_components":["/api/admin"],"remediation_complexity":"medium","cwe_id":"CWE-287","cvss_score":8.1},"severity":"high"}}]}}

Analyse maintenant:`;
  }

  /**
   * Scanner une vulnérabilité spécifique
   */
  async scanSingleVulnerability(url: string, vulnerabilityId: string): Promise<ClaudeScanResult> {
    const results = await this.scanWebsite(url, [vulnerabilityId]);
    return results[0];
  }

  /**
   * Analyse complète du site web avec détection de vulnérabilités
   */
  async analyzeWebsite(request: {
    url: string;
    name: string;
    depth: 'quick' | 'standard' | 'deep';
    vulnerabilities: string[];
  }): Promise<{
    scan_results: ClaudeScanResult[];
    score: number;
    summary: {
      total: number;
      passed: number;
      failed: number;
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  }> {
    try {
      // Scanner le site web
      const scanResults = await this.scanWebsite(request.url, request.vulnerabilities);

      // Validation des résultats
      if (!scanResults || scanResults.length === 0) {
        throw new Error('Aucun résultat de scan obtenu');
      }

      // Calculer le score de sécurité de manière déterministe
      const scoreData = this.calculateSecurityScore(scanResults);

      return {
        scan_results: scanResults,
        score: scoreData.score,
        summary: scoreData.summary
      };
    } catch (error) {
      console.error('Error analyzing website:', error);

      // En cas d'erreur, on lève une exception plutôt que de retourner des résultats aléatoires
      throw new Error(`Échec de l'analyse du site ${request.url}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Calcule le score de sécurité global basé sur les résultats du scan
   */
  private calculateSecurityScore(scanResults: ClaudeScanResult[]): {
    score: number;
    summary: {
      total: number;
      passed: number;
      failed: number;
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  } {
    const summary = {
      total: scanResults.length,
      passed: scanResults.filter(r => r.status === 'passed').length,
      failed: scanResults.filter(r => r.status === 'failed').length,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    };

    // Compter les vulnérabilités par sévérité
    scanResults.forEach(result => {
      if (result.status === 'failed' && result.structured_data.severity) {
        const severity = result.structured_data.severity;
        if (severity in summary) {
          summary[severity as keyof typeof summary]++;
        }
      }
    });

    // Calcul du score de sécurité déterministe (0-100)
    let score = 100;

    // Pénalités fixes par sévérité - valeurs déterministes
    const penalties = {
      critical: 25,  // -25 points par vulnérabilité critique
      high: 15,      // -15 points par vulnérabilité élevée
      medium: 8,     // -8 points par vulnérabilité moyenne
      low: 3         // -3 points par vulnérabilité faible
    };

    // Appliquer les pénalités de manière déterministe
    score = Math.max(0, score - (summary.critical * penalties.critical));
    score = Math.max(0, score - (summary.high * penalties.high));
    score = Math.max(0, score - (summary.medium * penalties.medium));
    score = Math.max(0, score - (summary.low * penalties.low));

    // Bonus pour les tests réussis - calcul déterministe
    if (summary.total > 0) {
      const passedBonus = Math.floor((summary.passed / summary.total) * 10);
      score = Math.min(100, score + passedBonus);
    }

    // Validation finale du score
    score = Math.max(0, Math.min(100, score));

    console.log(`📊 Score calculation: ${summary.critical} critical, ${summary.high} high, ${summary.medium} medium, ${summary.low} low => Final score: ${score}`);

    return { score, summary };
  }
}

export const enhancedClaudeService = new EnhancedClaudeService();