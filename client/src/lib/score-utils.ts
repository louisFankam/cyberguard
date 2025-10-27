export interface ScoreThresholds {
  secured: number;
  good: number;
  warning: number;
  critical: number;
}

export const SCORE_THRESHOLDS: ScoreThresholds = {
  secured: 90,
  good: 80,
  warning: 50,
  critical: 0,
};

export function getScoreLevel(score: number): {
  level: 'secured' | 'good' | 'warning' | 'critical';
  label: string;
  color: string;
  bgColor: string;
  icon: string;
} {
  if (score >= SCORE_THRESHOLDS.secured) {
    return {
      level: 'secured',
      label: 'Sécurisé',
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      icon: 'shield-check',
    };
  } else if (score >= SCORE_THRESHOLDS.good) {
    return {
      level: 'good',
      label: 'Bon',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      icon: 'check-circle',
    };
  } else if (score >= SCORE_THRESHOLDS.warning) {
    return {
      level: 'warning',
      label: 'Attention requise',
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      icon: 'alert-triangle',
    };
  } else {
    return {
      level: 'critical',
      label: 'Action immédiate requise',
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      icon: 'x-circle',
    };
  }
}

export function getScoreColor(score: number): string {
  const level = getScoreLevel(score);
  return level.color;
}

export function getScoreBgColor(score: number): string {
  const level = getScoreLevel(score);
  return level.bgColor;
}

export function getScoreLabel(score: number): string {
  const level = getScoreLevel(score);
  return level.label;
}

export function getScoreBadge(score: number | null | undefined): {
  text: string;
  color: string;
  bgColor: string;
  icon: string;
} {
  if (!score && score !== 0) {
    return {
      text: 'N/A',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
      icon: 'clock'
    };
  }

  const level = getScoreLevel(score);
  return {
    text: `${score}/100`,
    color: level.color,
    bgColor: level.bgColor,
    icon: level.icon
  };
}

export function getSecurityLevel(score: number): string {
  if (score >= 90) return 'Sécurisé';
  if (score >= 80) return 'Très bon';
  if (score >= 70) return 'Bon';
  if (score >= 50) return 'Attention requise';
  if (score >= 30) return 'Risqué';
  return 'Action immédiate requise';
}

export function getScoreExplanation(): {
  ranges: Array<{
    min: number;
    max: number;
    label: string;
    description: string;
    color: string;
    bgColor: string;
  }>;
} {
  return {
    ranges: [
      {
        min: 90,
        max: 100,
        label: 'Sécurisé',
        description: 'Site web très sécurisé avec peu ou pas de vulnérabilités critiques',
        color: 'text-green-600',
        bgColor: 'bg-green-100'
      },
      {
        min: 80,
        max: 89,
        label: 'Bon',
        description: 'Bon niveau de sécurité avec quelques améliorations possibles',
        color: 'text-blue-600',
        bgColor: 'bg-blue-100'
      },
      {
        min: 50,
        max: 79,
        label: 'Attention requise',
        description: 'Vulnérabilités modérées nécessitant une attention particulière',
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100'
      },
      {
        min: 0,
        max: 49,
        label: 'Action immédiate requise',
        description: 'Vulnérabilités critiques ou élevées nécessitant une action rapide',
        color: 'text-red-600',
        bgColor: 'bg-red-100'
      }
    ]
  };
}

export function getScoreIcon(iconName: string, className = "h-4 w-4"): JSX.Element | null {
  // Cette fonction retourne null car les icônes doivent être importées dans le composant
  // Le composant utilisera les icônes Lucide React directement
  return null;
}

export function getIconComponent(iconName: string): string {
  // Retourne le nom du composant d'icône à utiliser
  const iconMap: Record<string, string> = {
    'shield-check': 'ShieldCheck',
    'check-circle': 'CheckCircle',
    'alert-triangle': 'AlertTriangle',
    'x-circle': 'XCircle',
    'clock': 'Clock'
  };
  return iconMap[iconName] || 'Info';
}