import { Badge } from "@/components/ui/badge";
import { VulnerabilityFinding } from "@shared/schema";
import { CheckCircle, AlertTriangle, XCircle, Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProgressRoadmapProps {
  findings: VulnerabilityFinding[];
  scanStatus: string;
  progress: number;
}

const owaspSteps = [
  { id: "A01", name: "Broken Access Control", description: "Checking access control restrictions" },
  { id: "A02", name: "Cryptographic Failures", description: "Analyzing encryption and data protection" },
  { id: "A03", name: "Injection", description: "Testing for SQL, NoSQL, and OS injection" },
  { id: "A04", name: "Insecure Design", description: "Evaluating design and architecture flaws" },
  { id: "A05", name: "Security Misconfiguration", description: "Checking security configurations" },
  { id: "A06", name: "Vulnerable Components", description: "Scanning for outdated dependencies" },
  { id: "A07", name: "Authentication Failures", description: "Testing authentication mechanisms" },
  { id: "A08", name: "Data Integrity Failures", description: "Verifying software and data integrity" },
  { id: "A09", name: "Security Logging Failures", description: "Analyzing logging and monitoring" },
  { id: "A10", name: "SSRF", description: "Checking for Server-Side Request Forgery" },
];

export default function ProgressRoadmap({ findings, scanStatus, progress }: ProgressRoadmapProps) {
  const getStepStatus = (stepIndex: number, owaspId: string) => {
    const stepProgress = ((stepIndex + 1) / owaspSteps.length) * 100;
    
    if (progress < stepProgress - 10) {
      return "pending";
    }
    
    if (progress >= stepProgress - 10 && progress < stepProgress) {
      return "in_progress";
    }
    
    const finding = findings.find(f => f.owaspId === owaspId);
    if (finding) {
      return finding.status;
    }
    
    return progress >= stepProgress ? "passed" : "pending";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "passed":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "failed":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "in_progress":
        return <Loader2 className="h-5 w-5 text-primary animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string, finding?: VulnerabilityFinding) => {
    switch (status) {
      case "passed":
        return (
          <Badge variant="secondary" className="bg-green-500/10 text-green-500">
            Passed
          </Badge>
        );
      case "failed":
        const severity = finding?.severity || "medium";
        const severityColors: Record<string, string> = {
          critical: "bg-red-500/10 text-red-500",
          high: "bg-orange-500/10 text-orange-500", 
          medium: "bg-yellow-500/10 text-yellow-500",
          low: "bg-blue-500/10 text-blue-500",
        };
        return (
          <Badge variant="secondary" className={severityColors[severity]}>
            {finding?.severity ? finding.severity.charAt(0).toUpperCase() + finding.severity.slice(1) : "Unknown"} Issue
          </Badge>
        );
      case "in_progress":
        return (
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Scanning
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground">
            Pending
          </Badge>
        );
    }
  };

  const getStepDescription = (status: string, finding?: VulnerabilityFinding) => {
    if (status === "in_progress") {
      return "Analyzing security patterns...";
    }
    
    if (status === "failed" && finding) {
      return finding.description;
    }
    
    if (status === "passed") {
      return "No vulnerabilities detected";
    }
    
    return "Waiting to start...";
  };

  const getEstimatedTime = (stepIndex: number) => {
    if (scanStatus !== "running") return null;
    
    const currentStep = Math.floor(progress / 10);
    if (stepIndex < currentStep) return "Completed";
    if (stepIndex === currentStep) return "In progress";
    
    const remainingSteps = stepIndex - currentStep;
    const estimatedSeconds = remainingSteps * 30; // ~30 seconds per step
    
    if (estimatedSeconds < 60) return `~${estimatedSeconds}s`;
    return `~${Math.ceil(estimatedSeconds / 60)}min`;
  };

  return (
    <div className="space-y-4">
      {owaspSteps.map((step, index) => {
        const status = getStepStatus(index, step.id);
        const finding = findings.find(f => f.owaspId === step.id);
        const isActive = status === "in_progress";
        const estimatedTime = getEstimatedTime(index);
        
        return (
          <div
            key={step.id}
            className={cn(
              "flex items-start gap-4 p-4 rounded-lg border transition-all duration-200",
              isActive ? "border-primary bg-primary/5 shadow-md" : "border-border bg-card",
              status === "pending" && "opacity-60"
            )}
            data-testid={`roadmap-step-${step.id}`}
          >
            {/* Step Icon */}
            <div className="flex flex-col items-center">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center",
                status === "passed" && "bg-green-500/10",
                status === "failed" && "bg-red-500/10", 
                status === "in_progress" && "bg-primary/10",
                status === "pending" && "bg-muted"
              )}>
                {getStatusIcon(status)}
              </div>
              {index < owaspSteps.length - 1 && (
                <div className={cn(
                  "w-0.5 h-6 mt-2",
                  status === "passed" || status === "failed" ? "bg-primary" : "bg-border"
                )} />
              )}
            </div>

            {/* Step Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg" data-testid={`text-step-title-${step.id}`}>
                    {step.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {estimatedTime && (
                    <span className="text-xs text-muted-foreground">{estimatedTime}</span>
                  )}
                  {getStatusBadge(status, finding)}
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground mb-2">
                {getStepDescription(status, finding)}
              </p>
              
              {status === "in_progress" && (
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: "45%" }} />
                </div>
              )}
              
              {finding && status === "failed" && finding.technicalDetails && (
                <div className="mt-3 p-3 bg-muted rounded-lg">
                  <h4 className="font-medium text-sm mb-1">Technical Details</h4>
                  <div className="text-xs font-mono text-muted-foreground">
                    {typeof finding.technicalDetails === 'object' && finding.technicalDetails !== null ? (
                      <>
                        {Object.entries(finding.technicalDetails as Record<string, unknown>).map(([key, value]) => (
                          <div key={key}>
                            <span className="text-foreground">{key}:</span> {String(value)}
                          </div>
                        ))}
                      </>
                    ) : (
                      <span>{String(finding.technicalDetails)}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
