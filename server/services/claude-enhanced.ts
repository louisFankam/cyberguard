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
   * Validation robuste de la réponse JSON
   */
  private validateAndParseResponse(content: string): ClaudeResponse {
    try {
      // Nettoyer le contenu
      const cleanContent = content
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Supprimer les caractères de contrôle
        .replace(/\\n/g, '\\\\n') // Échapper les newlines
        .replace(/\\t/g, '\\\\t') // Échapper les tabs
        .trim();

      // Essayer de parser directement
      let claudeResponse = JSON.parse(cleanContent);

      // Valider la structure
      if (!claudeResponse?.structured_response?.scan_results) {
        throw new Error("Invalid response structure: missing structured_response.scan_results");
      }

      // Valider que scan_results est un tableau
      if (!Array.isArray(claudeResponse.structured_response.scan_results)) {
        throw new Error("Invalid response structure: scan_results is not an array");
      }

      return claudeResponse;
    } catch (parseError: any) {
      console.warn("Direct JSON parsing failed, attempting extraction:", parseError.message);

      // Essayer d'extraire le JSON du texte
      const jsonPatterns = [
        /\{[\s\S]*\}/, // JSON standard
        /```json\s*(\{[\s\S]*\})\s*```/, // JSON dans code block
        /"structured_response":\s*(\{[\s\S]*\})/ // JSON partiel
      ];

      for (const pattern of jsonPatterns) {
        const match = content.match(pattern);
        if (match) {
          try {
            const extractedJson = match[1] || match[0];
            const claudeResponse = JSON.parse(extractedJson);

            if (claudeResponse?.structured_response?.scan_results) {
              console.log("Successfully extracted JSON using pattern:", pattern);
              return claudeResponse;
            }
          } catch (extractionError: any) {
            console.warn("Pattern extraction failed:", extractionError.message);
            continue;
          }
        }
      }

      throw new Error(`Unable to parse valid JSON response: ${parseError.message}`);
    }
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

    // Retourner des résultats par défaut en cas d'échec total
    return this.getDefaultResults(selectedVulnerabilities, lastError);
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

  /**
   * Résultats par défaut en cas d'échec
   */
  private getDefaultResults(vulnerabilities: string[], error: any): ClaudeScanResult[] {
    console.error(`Generating default results for ${vulnerabilities.length} vulnerabilities due to error:`, error.message);

    return vulnerabilities.map(vulnId => {
      const vuln = owaspVulnerabilities.find(v => v.id === vulnId);
      return {
        vulnerability_type: vulnId,
        status: "failed" as const,
        structured_data: {
          confidence: 0.05, // Très faible confiance
          description: `Unable to analyze ${vuln?.name || vulnId}: ${error.message}`,
          evidence: [`API Error: ${error.message}`],
          recommendations: [
            "Check your internet connection",
            "Try the scan again later",
            "Contact support if the problem persists"
          ],
          technical_details: {
            original_error: error.message,
            error_type: error.name || 'Unknown',
            timestamp: new Date().toISOString()
          },
          severity: "medium" as const
        }
      };
    });
  }

  /**
   * Fonction de sleep utilitaire
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Construction du prompt amélioré
   */
  private buildScanPrompt(url: string, selectedVulnerabilities: string[]): string {
    const vulnList = selectedVulnerabilities.map(vulnId => {
      const vuln = owaspVulnerabilities.find(v => v.id === vulnId);
      return vuln ? `${vulnId}: ${vuln.name}` : vulnId;
    }).join('\n');

    return `Tu es un expert en cybersécurité spécialisé dans les tests OWASP Top 10 avec 15 ans d'expérience.

URL À ANALYSER: ${url}

VULNÉRABILITÉS À TESTER (${selectedVulnerabilities.length}):
${vulnList}

FORMAT DE RÉPONSE OBLIGATOIRE (JSON UNIQUEMENT):
{
  "structured_response": {
    "scan_results": [
      {
        "vulnerability_type": "A01: Broken Access Control",
        "status": "passed" ou "failed",
        "structured_data": {
          "confidence": 0.95,
          "description": "Description technique détaillée",
          "evidence": ["preuve spécifique 1", "preuve spécifique 2"],
          "recommendations": ["action corrective 1", "action corrective 2"],
          "technical_details": {
            "test_method": "méthode utilisée",
            "affected_components": ["composants affectés"],
            "remediation_complexity": "low|medium|high"
          },
          "severity": "low|medium|high|critical"
        }
      }
    ]
  }
}

INSTRUCTIONS CRITIQUES:
1. Analyse CHAQUE vulnérabilité demandée individuellement
2. Fournis des preuves techniques spécifiques (headers, réponses, codes)
3. Sois honnête sur les limites de ton analyse automatisée
4. Donne des recommandations ACTIONNABLES avec priorités
5. Évalue la confiance de tes résultats (0.1 à 1.0)
6. Adapte l'analyse selon les options choisies
7. RETOURNE UNIQUEMENT LE JSON - aucun texte supplémentaire

Commence ton analyse maintenant.`;
  }

  /**
   * Scanner une vulnérabilité spécifique
   */
  async scanSingleVulnerability(url: string, vulnerabilityId: string): Promise<ClaudeScanResult> {
    const results = await this.scanWebsite(url, [vulnerabilityId]);
    return results[0];
  }

  /**
   * Analyse complète du site web avec calcul de score de sécurité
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

      // Calculer le score de sécurité
      const scoreData = this.calculateSecurityScore(scanResults);

      return {
        scan_results: scanResults,
        score: scoreData.score,
        summary: scoreData.summary
      };
    } catch (error) {
      console.error('Error analyzing website:', error);

      // Retourner des résultats par défaut en cas d'erreur
      const defaultResults = this.getDefaultResults(request.vulnerabilities, error);
      const scoreData = this.calculateSecurityScore(defaultResults);

      return {
        scan_results: defaultResults,
        score: scoreData.score,
        summary: scoreData.summary
      };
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

    // Calcul du score de sécurité (0-100)
    let score = 100;

    // Pénalités par sévérité
    const penalties = {
      critical: 25,  // -25 points par vulnérabilité critique
      high: 15,      // -15 points par vulnérabilité élevée
      medium: 8,     // -8 points par vulnérabilité moyenne
      low: 3         // -3 points par vulnérabilité faible
    };

    // Appliquer les pénalités
    score -= summary.critical * penalties.critical;
    score -= summary.high * penalties.high;
    score -= summary.medium * penalties.medium;
    score -= summary.low * penalties.low;

    // Bonus pour les tests réussis
    const passedBonus = Math.floor((summary.passed / summary.total) * 10);
    score += passedBonus;

    // Assurer que le score reste entre 0 et 100
    score = Math.max(0, Math.min(100, score));

    return { score, summary };
  }
}

export const enhancedClaudeService = new EnhancedClaudeService();