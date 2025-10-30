import { jsPDF } from 'jspdf';
import { storage } from '../storage';
import { owaspVulnerabilities } from '@shared/schema';

interface ReportSection {
  title: string;
  page: number;
  subSections?: string[];
}

export class EnhancedPDFService {
  private doc: jsPDF;
  private sections: ReportSection[] = [];
  private currentY: number = 0;

  constructor() {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
  }

  async generateProfessionalScanReport(scanId: string): Promise<Buffer> {
    // Récupérer les données du scan
    const scan = await storage.getScan(scanId);
    if (!scan) {
      throw new Error('Scan not found');
    }

    const findings = await storage.getScanFindings(scanId);
    const user = await storage.getUser(scan.userId);

    // Palette de couleurs professionnelle (valeurs RGB valides pour jsPDF)
    const colors = {
      primary: [0, 48, 87],        // Bleu marine
      secondary: [0, 135, 68],      // Vert
      accent: [255, 87, 34],        // Orange
      danger: [220, 53, 69],        // Rouge
      warning: [255, 193, 7],       // Jaune
      info: [23, 162, 184],         // Cyan
      light: [248, 249, 250],       // Gris clair
      medium: [108, 117, 125],      // Gris moyen
      dark: [33, 37, 41],           // Gris foncé
      white: [255, 255, 255]        // Blanc
    };

    // Configuration du document
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // === PAGE DE GARDE ===
    this.addCoverPage(user, scan, findings, colors);

    // === TABLE DES MATIÈRES ===
    this.addTableOfContents(colors);

    // === INTRODUCTION ===
    this.addIntroduction(scan, findings, colors);

    // === RÉSUMÉ EXÉCUTIF ===
    this.addExecutiveSummary(scan, findings, colors);

    // === VULNÉRABILITÉS DÉTAILLÉES ===
    this.addDetailedVulnerabilities(findings, colors);

    // === RECOMMANDATIONS ===
    this.addRecommendations(findings, colors);

    // === CONCLUSION ===
    this.addConclusion(scan, findings, colors);

    // Ajouter les pieds de page
    this.addFooters(colors);

    return Buffer.from(this.doc.output('arraybuffer'));
  }

  private addCoverPage(user: any, scan: any, findings: any[], colors: any): void {
    // Fond principal
    this.doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.rect(0, 0, 210, 297, 'F');

    // Bande supérieure
    this.doc.setFillColor(colors.accent[0], colors.accent[1], colors.accent[2]);
    this.doc.rect(0, 0, 210, 20, 'F');

    // Espace blanc pour le contenu
    this.doc.setFillColor(colors.white[0], colors.white[1], colors.white[2]);
    this.doc.rect(15, 30, 180, 242, 'F');

    // Titre
    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(28);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('CYBERGUARD AI', 105, 60, { align: 'center' });

    // Sous-titre
    this.doc.setTextColor(colors.accent[0], colors.accent[1], colors.accent[2]);
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text('RAPPORT D\'AUDIT DE SÉCURITÉ', 105, 75, { align: 'center' });

    // Ligne de séparation
    this.doc.setDrawColor(colors.accent[0], colors.accent[1], colors.accent[2]);
    this.doc.setLineWidth(1);
    this.doc.line(40, 85, 170, 85);

    // URL analysée
    this.doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
    this.doc.rect(30, 100, 150, 15, 'F');

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('URL Analysée :', 35, 110);

    this.doc.setFont('helvetica', 'normal');
    const url = scan.url.length > 50 ? scan.url.substring(0, 47) + '...' : scan.url;
    this.doc.text(url, 105, 110, { align: 'center' });

    // Score de sécurité
    const scoreColor = this.getScoreColor(scan.score, colors);
    this.doc.setTextColor(scoreColor[0], scoreColor[1], scoreColor[2]);
    this.doc.setFontSize(36);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(`${scan.score}/100`, 105, 145, { align: 'center' });

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(14);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(this.getSecurityLevel(scan.score), 105, 160, { align: 'center' });

    // Informations
    this.doc.setFontSize(11);
    this.doc.text(`Date : ${new Date(scan.created_at).toLocaleDateString('fr-FR')}`, 105, 190, { align: 'center' });
    this.doc.text(`Vulnérabilités : ${findings.length}`, 105, 200, { align: 'center' });
    this.doc.text(`Client : ${user?.name || 'Confidentiel'}`, 105, 210, { align: 'center' });

    // Mention confidentiel
    this.doc.setTextColor(colors.warning[0], colors.warning[1], colors.warning[2]);
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'italic');
    this.doc.text('DOCUMENT CONFIDENTIEL', 105, 250, { align: 'center' });
  }

  private addTableOfContents(colors: any): void {
    this.doc.addPage();
    this.currentY = 30;

    // En-tête
    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(20);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('TABLE DES MATIÈRES', 105, this.currentY, { align: 'center' });

    // Ligne
    this.doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setLineWidth(0.5);
    this.doc.line(30, this.currentY + 5, 180, this.currentY + 5);

    this.currentY += 25;

    // Sections
    const sections = [
      { title: 'Introduction', page: 3 },
      { title: 'Résumé Exécutif', page: 4 },
      { title: 'Vulnérabilités Détectées', page: 5 },
      { title: 'Recommandations', page: 6 },
      { title: 'Conclusion', page: 7 }
    ];

    sections.forEach((section) => {
      this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
      this.doc.setFontSize(12);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(section.title, 35, this.currentY);

      this.doc.setTextColor(colors.medium[0], colors.medium[1], colors.medium[2]);
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');
      this.doc.text(`Page ${section.page}`, 170, this.currentY);

      this.currentY += 15;
    });
  }

  private addIntroduction(scan: any, findings: any[], colors: any): void {
    this.doc.addPage();
    this.currentY = 30;

    this.addSectionHeader('1. INTRODUCTION', colors);

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(11);
    this.doc.setFont('helvetica', 'normal');

    const introText = `Ce rapport présente les résultats de l'audit de sécurité mené sur l'application web hébergée à l'adresse ${scan.url}. ` +
                    `L'analyse a été réalisée conformément aux standards OWASP Top 10 2021 et a identifié ${findings.length} vulnérabilités potentielles.`;

    const lines = this.doc.splitTextToSize(introText, 140);
    lines.forEach((line: string) => {
      this.doc.text(line, 35, this.currentY);
      this.currentY += 6;
    });

    this.currentY += 20;

    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Périmètre de l\'audit :', 35, this.currentY);
    this.currentY += 10;

    this.doc.setFont('helvetica', 'normal');
    const scopeText = `• Vulnérabilités OWASP Top 10\n• Tests automatisés et analyse manuelle\n• Évaluation des contrôles d'accès\n• Analyse des configurations de sécurité`;

    const scopeLines = this.doc.splitTextToSize(scopeText, 140);
    scopeLines.forEach((line: string) => {
      this.doc.text(line, 35, this.currentY);
      this.currentY += 6;
    });
  }

  private addExecutiveSummary(scan: any, findings: any[], colors: any): void {
    this.doc.addPage();
    this.currentY = 30;

    this.addSectionHeader('2. RÉSUMÉ EXÉCUTIF', colors);

    // Score visuel
    const scoreColor = this.getScoreColor(scan.score, colors);
    this.doc.setFillColor(scoreColor[0], scoreColor[1], scoreColor[2]);
    this.doc.rect(60, this.currentY, 90, 30, 'F');

    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(24);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(`${scan.score}/100`, 105, this.currentY + 20, { align: 'center' });

    this.currentY += 40;

    // Statistiques
    const stats = this.calculateStats(findings);

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Statistiques des Vulnérabilités :', 35, this.currentY);
    this.currentY += 10;

    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`• Total : ${stats.total}`, 35, this.currentY);
    this.currentY += 6;
    this.doc.text(`• Critiques : ${stats.critical}`, 35, this.currentY);
    this.currentY += 6;
    this.doc.text(`• Hautes : ${stats.high}`, 35, this.currentY);
    this.currentY += 6;
    this.doc.text(`• Moyennes : ${stats.medium}`, 35, this.currentY);
    this.currentY += 6;
    this.doc.text(`• Faibles : ${stats.low}`, 35, this.currentY);
  }

  private addDetailedVulnerabilities(findings: any[], colors: any): void {
    this.doc.addPage();
    this.currentY = 30;

    this.addSectionHeader('3. VULNÉRABILITÉS DÉTECTÉES', colors);

    // Trier par sévérité
    const sortedFindings = [...findings].sort((a, b) => {
      const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    });

    sortedFindings.forEach((finding, index) => {
      if (this.currentY > 230) {
        this.doc.addPage();
        this.currentY = 30;
      }

      // En-tête de vulnérabilité
      const severityColor = this.getSeverityColor(finding.severity, colors);
      this.doc.setFillColor(severityColor[0], severityColor[1], severityColor[2]);
      this.doc.rect(35, this.currentY, 140, 10, 'F');

      this.doc.setTextColor(255, 255, 255);
      this.doc.setFontSize(11);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(`${index + 1}. [${finding.severity.toUpperCase()}] ${finding.title}`, 40, this.currentY + 7);

      this.currentY += 15;

      // Description
      this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');

      const descLines = this.doc.splitTextToSize(finding.description, 140);
      descLines.forEach((line: string) => {
        if (this.currentY > 270) {
          this.doc.addPage();
          this.currentY = 30;
        }
        this.doc.text(line, 35, this.currentY);
        this.currentY += 5;
      });

      this.currentY += 15;
    });
  }

  private addRecommendations(findings: any[], colors: any): void {
    this.doc.addPage();
    this.currentY = 30;

    this.addSectionHeader('4. RECOMMANDATIONS', colors);

    const recommendations = this.generateRecommendations(findings);

    recommendations.forEach((rec, index) => {
      if (this.currentY > 230) {
        this.doc.addPage();
        this.currentY = 30;
      }

      // Titre
      this.doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
      this.doc.rect(35, this.currentY, 140, 8, 'F');

      this.doc.setTextColor(255, 255, 255);
      this.doc.setFontSize(11);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(`${index + 1}. ${rec.title}`, 40, this.currentY + 6);

      this.currentY += 12;

      // Description
      this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');

      const lines = this.doc.splitTextToSize(rec.description, 140);
      lines.forEach((line: string) => {
        this.doc.text(line, 35, this.currentY);
        this.currentY += 5;
      });

      this.currentY += 15;
    });
  }

  private addConclusion(scan: any, findings: any[], colors: any): void {
    this.doc.addPage();
    this.currentY = 30;

    this.addSectionHeader('5. CONCLUSION', colors);

    this.doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
    this.doc.setFontSize(11);
    this.doc.setFont('helvetica', 'normal');

    const stats = this.calculateStats(findings);
    const conclusionText = `L'audit de sécurité a identifié ${stats.total} vulnérabilités nécessitant une attention particulière. ` +
                         `Avec un score de sécurité de ${scan.score}/100, le niveau de risque est considéré comme ${this.getSecurityLevel(scan.score).toLowerCase()}. ` +
                         `Il est recommandé de traiter les vulnérabilités critiques et hautes dans les plus brefs délais.`;

    const lines = this.doc.splitTextToSize(conclusionText, 140);
    lines.forEach((line: string) => {
      this.doc.text(line, 35, this.currentY);
      this.currentY += 6;
    });

    this.currentY += 20;

    // Prochaines étapes
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Prochaines étapes recommandées :', 35, this.currentY);
    this.currentY += 10;

    this.doc.setFont('helvetica', 'normal');
    const nextSteps = '1. Corriger les vulnérabilités critiques immédiatement\n' +
                    '2. Planifier la correction des vulnérabilités hautes\n' +
                    '3. Mettre en place des scans de sécurité réguliers\n' +
                    '4. Former les équipes aux bonnes pratiques de sécurité';

    const stepLines = this.doc.splitTextToSize(nextSteps, 140);
    stepLines.forEach((line: string) => {
      this.doc.text(line, 35, this.currentY);
      this.currentY += 6;
    });
  }

  private addFooters(colors: any): void {
    const pageCount = this.doc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      this.doc.setPage(i);

      // Pied de page
      this.doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
      this.doc.rect(0, 285, 210, 12, 'F');

      // Ligne
      this.doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
      this.doc.setLineWidth(0.5);
      this.doc.line(20, 285, 190, 285);

      // Texte
      this.doc.setTextColor(colors.medium[0], colors.medium[1], colors.medium[2]);
      this.doc.setFontSize(8);
      this.doc.setFont('helvetica', 'normal');
      this.doc.text('Généré par CyberGuard AI - Rapport d\'Audit de Sécurité', 105, 290, { align: 'center' });
      this.doc.text(`Page ${i} sur ${pageCount}`, 105, 295, { align: 'center' });

      // Mention confidentiel
      this.doc.setTextColor(colors.warning[0], colors.warning[1], colors.warning[2]);
      this.doc.text('CONFIDENTIEL', 105, 300, { align: 'center' });
    }
  }

  // Méthodes utilitaires
  private addSectionHeader(title: string, colors: any): void {
    this.doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setFontSize(18);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(title, 105, this.currentY, { align: 'center' });

    this.doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    this.doc.setLineWidth(1);
    this.doc.line(30, this.currentY + 5, 180, this.currentY + 5);

    this.currentY += 20;
  }

  private getScoreColor(score: number, colors: any): number[] {
    if (score >= 80) return colors.secondary;
    if (score >= 60) return colors.warning;
    return colors.danger;
  }

  private getSeverityColor(severity: string, colors: any): number[] {
    switch (severity) {
      case 'critical': return colors.danger;
      case 'high': return colors.warning;
      case 'medium': return colors.accent;
      default: return colors.secondary;
    }
  }

  private getSecurityLevel(score: number): string {
    if (score >= 80) return 'SÉCURISÉ';
    if (score >= 60) return 'MODÉRÉ';
    if (score >= 40) return 'À RISQUE';
    return 'CRITIQUE';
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

  private generateRecommendations(findings: any[]): Array<{title: string, description: string}> {
    const recommendations: Array<{title: string, description: string}> = [];

    const hasCritical = findings.some(f => f.severity === 'critical');
    const hasHigh = findings.some(f => f.severity === 'high');
    const hasInjection = findings.some(f => f.title.toLowerCase().includes('injection'));

    if (hasCritical) {
      recommendations.push({
        title: 'Action Immédiate Requise',
        description: 'Des vulnérabilités critiques ont été identifiées. Une action immédiate est nécessaire pour sécuriser l\'application.'
      });
    }

    if (hasInjection) {
      recommendations.push({
        title: 'Sécurisation des Entrées',
        description: 'Implémentez la validation et l\'assainissement de toutes les entrées utilisateur pour prévenir les injections.'
      });
    }

    if (hasHigh) {
      recommendations.push({
        title: 'Plan de Correction Prioritaire',
        description: 'Établissez un plan de correction prioritaire pour les vulnérabilités de haute criticité.'
      });
    }

    recommendations.push({
      title: 'Surveillance Continue',
      description: 'Mettez en place des audits de sécurité réguliers et maintenez vos dépendances à jour.'
    });

    return recommendations;
  }
}

export const enhancedPdfService = new EnhancedPDFService();