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

export class ClaudeService {
  private apiKey: string;
  private apiUrl: string;

  constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY || "";
    this.apiUrl = process.env.CLAUDE_API_URL || "https://api.z.ai/api/anthropic/v1/messages";

    if (!this.apiKey) {
      console.warn("CLAUDE_API_KEY environment variable not found, using fallback");
    }
  }

  async scanWebsite(url: string, selectedVulnerabilities: string[]): Promise<ClaudeScanResult[]> {
    const prompt = this.buildScanPrompt(url, selectedVulnerabilities);
    
    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-3-5-sonnet-20241022",
          max_tokens: 4000,
          temperature: 0.1,
          messages: [
            {
              role: "user",
              content: prompt
            }
          ]
        }),
        signal: AbortSignal.timeout(300000) // 5 minutes timeout
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Extraire le contenu de la réponse Anthropic
      const content = data.content?.[0]?.text || "{}";

      // Parser le JSON contenu dans le texte de réponse avec gestion d'erreur robuste
      let claudeResponse: ClaudeResponse;
      try {
        // Nettoyer le contenu - supprimer les caractères problématiques
        const cleanContent = content.replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim();
        claudeResponse = JSON.parse(cleanContent);
      } catch (parseError: any) {
        console.warn("Failed to parse Claude response, attempting to extract JSON:", parseError.message);

        // Essayer d'extraire le JSON du texte s'il est inclus dans du contenu supplémentaire
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            claudeResponse = JSON.parse(jsonMatch[0]);
          } catch (e) {
            throw new Error(`Invalid JSON response from Claude API: ${parseError.message}`);
          }
        } else {
          throw new Error(`No valid JSON found in Claude response: ${parseError.message}`);
        }
      }

      return claudeResponse.structured_response.scan_results;
    } catch (error: any) {
      console.error("Error calling Claude API:", error);
      
      // En cas d'erreur, retourner des résultats par défaut
      return selectedVulnerabilities.map(vulnId => ({
        vulnerability_type: vulnId,
        status: "failed" as const,
        structured_data: {
          confidence: 0.1,
          description: `Failed to analyze ${vulnId}: ${error.message}`,
          evidence: [`API Error: ${error.message}`],
          recommendations: ["Try running the scan again", "Check if the website is accessible"],
          technical_details: { error: error.message },
          severity: "medium" as const
        }
      }));
    }
  }

  private buildScanPrompt(url: string, selectedVulnerabilities: string[]): string {
    const vulnList = selectedVulnerabilities.map(vulnId => {
      const vuln = owaspVulnerabilities.find(v => v.id === vulnId);
      return vuln ? `${vulnId}: ${vuln.name}` : vulnId;
    }).join('\n');

    return `Tu es un expert en cybersécurité spécialisé dans les tests OWASP Top 10. 
Analyse l'URL suivante pour les vulnérabilités spécifiées :

URL à analyser: ${url}

Vulnérabilités à tester:
${vulnList}

Pour chaque vulnérabilité, effectue une analyse complète et retourne les résultats au format JSON suivant :

{
  "structured_response": {
    "scan_results": [
      {
        "vulnerability_type": "A01: Broken Access Control",
        "status": "passed" ou "failed",
        "structured_data": {
          "confidence": 0.95,
          "description": "Description détaillée de l'analyse",
          "evidence": ["preuve 1", "preuve 2"],
          "recommendations": ["recommandation 1", "recommandation 2"],
          "technical_details": {"détail_technique": "valeur"},
          "severity": "low" | "medium" | "high" | "critical"
        }
      }
    ]
  }
}

Instructions importantes :
1. Sois méticuleux dans ton analyse
2. Fournis des preuves spécifiques quand possible
3. Donne des recommandations actionnables
4. Évalue la sévérité de manière réaliste
5. Sois honnête sur les limites de ton analyse
6. Retourne UNIQUEMENT le JSON, pas de texte supplémentaire
7. Adapte l'analyse selon les options choisies (redirects, sous-domaines, SSL)

Commence ton analyse maintenant.`;
  }

  // Fonction pour scanner une vulnérabilité spécifique (optionnel, pour usage futur)
  async scanSingleVulnerability(url: string, vulnerabilityId: string): Promise<ClaudeScanResult> {
    const result = await this.scanWebsite(url, [vulnerabilityId]);
    return result[0];
  }
}

export const claudeService = new ClaudeService();