import { jsPDF } from 'jspdf';
import { storage } from '../storage';

export class PDFService {
  private doc: jsPDF;

  constructor() {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
  }

  async generateScanReport(scanId: string): Promise<Buffer> {
    // Récupérer les données du scan
    const scan = await storage.getScan(scanId);
    if (!scan) {
      throw new Error('Scan not found');
    }

    const findings = await storage.getScanFindings(scanId);
    const user = await storage.getUser(scan.userId);

    // Configuration du document
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Couleurs professionnelles cyber-sécurité
    const colors = {
      primary: [0, 48, 87],      // Bleu marine
      secondary: [0, 135, 68],    // Vert
      accent: [255, 87, 34],      // Orange
      danger: [220, 53, 69],      // Rouge
      warning: [255, 193, 7],     // Jaune
      light: [248, 249, 250],    // Gris clair
      dark: [33, 37, 41]         // Gris foncé
    };

    let yPosition = 20;

    // === HEADER ===
    this.addHeader(user, scan, colors, yPosition);
    yPosition += 45;

    // === RÉSUMÉ EXÉCUTIF ===
    yPosition = this.addExecutiveSummary(scan, findings, colors, yPosition);

    // Nouvelle page si nécessaire
    if (yPosition > 200) {
      this.doc.addPage();
      yPosition = 20;
    }

    // === MÉTRIQUES DE SÉCURITÉ ===
    yPosition = this.addSecurityMetrics(findings, colors, yPosition);

    // Nouvelle page si nécessaire
    if (yPosition > 180) {
      this.doc.addPage();
      yPosition = 20;
    }

    // === VULNÉRABILITÉS DÉTAILLÉES ===
    yPosition = this.addDetailedVulnerabilities(findings, colors, yPosition);

    // === RECOMMANDATIONS ===
    if (yPosition > 160) {
      this.doc.addPage();
      yPosition = 20;
    }
    this.addRecommendations(findings, colors, yPosition);

    // === FOOTER ===
    this.addFooter(colors);

    return Buffer.from(this.doc.output('arraybuffer'));
  }

  private addHeader(user: any, scan: any, colors: any, y: number) {
    // Fond header
    this.doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.rect(0, 0, 210, 40, 'F');

    // Logo fictif (texte stylisé)
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(24);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('CYBERGUARD', 20, 20);

    this.doc.setFontSize(14);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text('Security Audit Report', 20, 28);

    // Informations du scan
    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(10);
    this.doc.text(`Scan ID: ${scan.id}`, 120, 15);
    this.doc.text(`Date: ${new Date(scan.created_at).toLocaleDateString('fr-FR')}`, 120, 22);
    this.doc.text(`Client: ${user?.name || 'N/A'}`, 120, 29);

    // Ligne de séparation
    this.doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setLineWidth(0.5);
    this.doc.line(20, y, 190, y);
  }

  private addExecutiveSummary(scan: any, findings: any[], colors: any, y: number): number {
    let yPos = y; // Create mutable local variable

    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Résumé Exécutif', 20, yPos);
    yPos += 10;

    // Score de sécurité
    this.doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
    this.doc.roundedRect(20, yPos, 170, 25, 3, 3, 'F');

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(12);
    this.doc.text(`Score de Sécurité Global:`, 30, yPos + 8);

    // Score coloré
    let scoreColor;
    if (scan.score >= 80) {
      scoreColor = colors.secondary;
    } else if (scan.score >= 50) {
      scoreColor = colors.warning;
    } else {
      scoreColor = colors.danger;
    }

    this.doc.setTextColor(scoreColor[0], scoreColor[1], scoreColor[2]);
    this.doc.setFontSize(20);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(`${scan.score}/100`, 120, yPos + 12);

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`${this.getSecurityLevel(scan.score)}`, 145, yPos + 12);
    yPos += 30;

    // Statistiques
    const stats = this.calculateStats(findings);

    this.doc.setFontSize(11);
    this.doc.text(`Total des vulnérabilités détectées: ${stats.total}`, 20, yPos);
    yPos += 6;
    this.doc.text(`Critiques: ${stats.critical} | Hautes: ${stats.high} | Moyennes: ${stats.medium} | Faibles: ${stats.low}`, 20, yPos);
    yPos += 6;
    this.doc.text(`URL analysée: ${scan.url}`, 20, yPos);
    yPos += 10;

    // Description
    this.doc.setFontSize(10);
    const description = `Ce rapport présente les résultats de l'analyse de sécurité automatisée effectuée sur ${scan.url}. ` +
                      `L'analyse a identifié ${stats.total} vulnérabilités potentielles réparties selon leur niveau de criticité.`;

    const lines = this.doc.splitTextToSize(description, 170);
    lines.forEach((line: string) => {
      this.doc.text(line, 20, yPos);
      yPos += 5;
    });

    return yPos + 10;
  }

  private addSecurityMetrics(findings: any[], colors: any, y: number): number {
    let yPos = y; // Create mutable local variable

    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Métriques de Sécurité', 20, yPos);
    yPos += 10;

    const stats = this.calculateStats(findings);

    // Graphique à barres horizontal (plus simple et compatible avec jsPDF)
    const barWidth = 80;
    const barHeight = 8;
    const startX = 50;
    let currentY = yPos + 20;

    const segments = [
      { label: 'Critique', value: stats.critical, color: colors.danger },
      { label: 'Haute', value: stats.high, color: colors.warning },
      { label: 'Moyenne', value: stats.medium, color: colors.accent },
      { label: 'Faible', value: stats.low, color: colors.secondary }
    ];

    segments.forEach((segment) => {
      if (segment.value > 0) {
        // Label
        this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
        this.doc.setFontSize(10);
        this.doc.text(segment.label, startX - 30, currentY);

        // Barre de fond
        this.doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
        this.doc.rect(startX, currentY - barHeight/2, barWidth, barHeight, 'F');

        // Barre de valeur
        const percentage = (segment.value / stats.total) * 100;
        const actualWidth = (percentage / 100) * barWidth;
        this.doc.setFillColor(segment.color[0], segment.color[1], segment.color[2]);
        this.doc.rect(startX, currentY - barHeight/2, actualWidth, barHeight, 'F');

        // Pourcentage
        this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
        this.doc.setFontSize(9);
        this.doc.text(`${segment.value} (${Math.round(percentage)}%)`, startX + barWidth + 10, currentY);

        currentY += 15;
      }
    });

    return currentY + 20;
  }

  private addDetailedVulnerabilities(findings: any[], colors: any, y: number): number {
    let yPos = y; // Create mutable local variable

    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Vulnérabilités Détectées', 20, yPos);
    yPos += 10;

    findings.forEach((finding, index) => {
      // Vérifier si on a besoin d'une nouvelle page
      if (yPos > 220) {
        this.doc.addPage();
        yPos = 20;
      }

      // Carte de vulnérabilité
      this.doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
      this.doc.roundedRect(20, yPos, 170, 8, 2, 2, 'F');

      // Titre avec couleur selon sévérité
      let severityColor;
      if (finding.severity === 'critical') {
        severityColor = colors.danger;
      } else if (finding.severity === 'high') {
        severityColor = colors.warning;
      } else if (finding.severity === 'medium') {
        severityColor = colors.accent;
      } else {
        severityColor = colors.secondary;
      }

      this.doc.setTextColor(severityColor[0], severityColor[1], severityColor[2]);
      this.doc.setFontSize(12);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(`[${finding.severity.toUpperCase()}] ${finding.title}`, 25, yPos + 5);
      yPos += 12;

      // Description
      this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');
      const descLines = this.doc.splitTextToSize(finding.description, 165);
      descLines.forEach((line: string) => {
        if (yPos > 270) {
          this.doc.addPage();
          yPos = 20;
        }
        this.doc.text(line, 25, yPos);
        yPos += 5;
      });

      // Recommandations si disponibles
      if (finding.recommendations && finding.recommendations.length > 0) {
        yPos += 5;
        this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        this.doc.setFontSize(9);
        this.doc.setFont('helvetica', 'bold');
        this.doc.text('Recommandations:', 25, yPos);
        yPos += 5;

        this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
        this.doc.setFont('helvetica', 'normal');
        finding.recommendations.slice(0, 3).forEach((rec: string) => {
          if (yPos > 270) {
            this.doc.addPage();
            yPos = 20;
          }
          const recLines = this.doc.splitTextToSize(`• ${rec}`, 160);
          recLines.forEach((line: string) => {
            this.doc.text(line, 30, yPos);
            yPos += 4;
          });
        });
      }

      yPos += 8;
    });

    return yPos + 10;
  }

  private addRecommendations(findings: any[], colors: any, y: number): void {
    let yPos = y; // Create mutable local variable

    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Recommandations Prioritaires', 20, yPos);
    yPos += 10;

    // Recommandations générales basées sur les vulnérabilités trouvées
    const recommendations = this.generateRecommendations(findings);

    recommendations.forEach((rec, index) => {
      if (yPos > 250) {
        this.doc.addPage();
        yPos = 20;
      }

      this.doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
      this.doc.roundedRect(20, yPos, 170, 6, 2, 2, 'F');

      this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
      this.doc.setFontSize(11);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(`${index + 1}. ${rec.title}`, 25, yPos + 4);
      yPos += 10;

      this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');
      const lines = this.doc.splitTextToSize(rec.description, 165);
      lines.forEach((line: string) => {
        this.doc.text(line, 25, yPos);
        yPos += 5;
      });

      yPos += 8;
    });
  }

  private addFooter(colors: any): void {
    const pageCount = this.doc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      this.doc.setPage(i);

      // Ligne de séparation
      this.doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
      this.doc.setLineWidth(0.5);
      this.doc.line(20, 285, 190, 285);

      // Texte du footer
      this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
      this.doc.setFontSize(9);
      this.doc.setFont('helvetica', 'normal');
      this.doc.text('Ce rapport a été généré par CyberGuard AI', 20, 290);
      this.doc.text(`Page ${i} sur ${pageCount}`, 170, 290);

      // Mention confidentiel
      this.doc.setTextColor(colors.warning[0], colors.warning[1], colors.warning[2]);
      this.doc.setFontSize(8);
      this.doc.text('CONFIDENTIEL - Usage interne uniquement', 105, 295, { align: 'center' });
    }
  }

  private calculateStats(findings: any[]) {
    const stats = {
      total: findings.length,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    };

    findings.forEach(finding => {
      switch (finding.severity) {
        case 'critical': stats.critical++; break;
        case 'high': stats.high++; break;
        case 'medium': stats.medium++; break;
        case 'low': stats.low++; break;
      }
    });

    return stats;
  }

  private getSecurityLevel(score: number): string {
    if (score >= 80) return 'SÉCURISÉ';
    if (score >= 60) return 'MODÉRÉ';
    if (score >= 40) return 'À RISQUE';
    return 'CRITIQUE';
  }


  private generateRecommendations(findings: any[]): Array<{title: string, description: string}> {
    const recommendations: Array<{title: string, description: string}> = [];

    const hasCritical = findings.some(f => f.severity === 'critical');
    const hasHigh = findings.some(f => f.severity === 'high');
    const hasInjection = findings.some(f => f.title.toLowerCase().includes('injection'));
    const hasXSS = findings.some(f => f.title.toLowerCase().includes('xss'));
    const hasSSL = findings.some(f => f.title.toLowerCase().includes('ssl') || f.title.toLowerCase().includes('tls'));

    if (hasCritical) {
      recommendations.push({
        title: 'Action Immédiate Requise',
        description: 'Des vulnérabilités critiques ont été identifiées. Une action immédiate est nécessaire pour sécuriser l\'application avant sa mise en production.'
      });
    }

    if (hasInjection) {
      recommendations.push({
        title: 'Sécurisation des Requêtes',
        description: 'Implémentez des requêtes paramétrées et des procédures stockées pour prévenir les injections SQL. Validez et assainissez toutes les entrées utilisateur.'
      });
    }

    if (hasXSS) {
      recommendations.push({
        title: 'Protection contre XSS',
        description: 'Implémentez un encodage de sortie approprié, utilisez des politiques de sécurité de contenu (CSP) et maintenez vos bibliothèques à jour.'
      });
    }

    if (hasSSL) {
      recommendations.push({
        title: 'Configuration SSL/TLS',
        description: 'Mettez à jour vos certificats SSL/TLS et configurez des protocoles de chiffrement robustes. Désactivez les versions obsolètes de SSL/TLS.'
      });
    }

    if (hasHigh) {
      recommendations.push({
        title: 'Plan de Correction Prioritaire',
        description: 'Établissez un plan de correction prioritaire pour les vulnérabilités de haute criticité. Allouez les ressources nécessaires pour les résoudre dans les plus brefs délais.'
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        title: 'Maintien de la Sécurité',
        description: 'Continuez à surveiller régulièrement votre application. Mettez en place des scans de sécurité périodiques et maintenez vos dépendances à jour.'
      });
    }

    return recommendations;
  }
}

export const pdfService = new PDFService();