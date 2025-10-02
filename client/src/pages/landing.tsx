import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Bot, Clock, FileText, Smartphone, Lock } from "lucide-react";

export default function LandingPage() {
  const features = [
    {
      icon: Bot,
      title: "AI-Powered Detection",
      description: "Advanced machine learning algorithms detect vulnerabilities that traditional scanners miss.",
      points: ["Deep learning models", "Pattern recognition", "Zero-day detection"]
    },
    {
      icon: Shield,
      title: "OWASP Top 10 Coverage",
      description: "Complete scanning for all OWASP Top 10 vulnerabilities with detailed remediation guides.",
      points: ["Injection attacks", "Authentication flaws", "Sensitive data exposure"]
    },
    {
      icon: Clock,
      title: "Real-Time Monitoring",
      description: "Watch your scan progress in real-time with detailed status updates at every step.",
      points: ["Live progress tracking", "Instant notifications", "Step-by-step breakdown"]
    },
    {
      icon: FileText,
      title: "Detailed Reports",
      description: "Comprehensive reports with severity rankings, code examples, and fix recommendations.",
      points: ["PDF/JSON export", "Executive summaries", "Technical details"]
    },
    {
      icon: Smartphone,
      title: "Mobile-First Design",
      description: "Access your security dashboard from any device with our responsive interface.",
      points: ["Responsive design", "Touch-optimized", "Fast loading"]
    },
    {
      icon: Lock,
      title: "Developer-Friendly",
      description: "Integrate with your CI/CD pipeline with our API and webhooks support.",
      points: ["REST API", "Webhook notifications", "CLI tools"]
    }
  ];

  const steps = [
    { number: 1, title: "Sign Up", description: "Create your free account in seconds" },
    { number: 2, title: "Enter URL", description: "Provide your website URL to scan" },
    { number: 3, title: "Start Scan", description: "AI analyzes OWASP vulnerabilities" },
    { number: 4, title: "Get Report", description: "Review findings and fix issues" }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Shield className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold gradient-text">CyberGuard AI</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-primary transition-colors font-medium">Features</a>
              <a href="#how-it-works" className="text-muted-foreground hover:text-primary transition-colors font-medium">How It Works</a>
              <a href="#pricing" className="text-muted-foreground hover:text-primary transition-colors font-medium">Pricing</a>
              <Link href="/login" className="text-muted-foreground hover:text-primary font-medium">
                <a>Sign In</a>
              </Link>
              <Link href="/signup">
                <a>
                  <Button className="glow-orange" data-testid="button-signup">Get Started</Button>
                </a>
              </Link>
            </div>
            
            <button className="md:hidden text-foreground" data-testid="button-mobile-menu">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="py-20 lg:py-32 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center space-x-2 bg-card border border-border rounded-full px-4 py-2 mb-8">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
              <span className="text-sm text-muted-foreground">AI-Powered Security Scanning</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold mb-6 leading-tight">
              Secure Your Website<br/>
              <span className="gradient-text">Against OWASP Threats</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto mb-12">
              Automated vulnerability scanning powered by AI. Detect and fix security issues before hackers exploit them. OWASP Top 10 compliance made simple.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
              <Link href="/signup">
                <a>
                  <Button size="lg" className="glow-orange text-lg px-8 py-4" data-testid="button-start-free-scan">
                    Start Free Scan
                    <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </Button>
                </a>
              </Link>
              <Button variant="outline" size="lg" className="text-lg px-8 py-4" data-testid="button-watch-demo">
                <svg className="mr-2 h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Watch Demo
              </Button>
            </div>
            
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">10K+</div>
                <div className="text-sm text-muted-foreground">Scans Completed</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">99.9%</div>
                <div className="text-sm text-muted-foreground">Accuracy Rate</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">24/7</div>
                <div className="text-sm text-muted-foreground">Monitoring</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">&lt; 5min</div>
                <div className="text-sm text-muted-foreground">Avg Scan Time</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 bg-card/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Complete Security Suite</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powered by AI and designed for modern web applications
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-card border-border card-hover">
                <CardContent className="p-8">
                  <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center mb-6">
                    <feature.icon className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground mb-4">
                    {feature.description}
                  </p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {feature.points.map((point, pointIndex) => (
                      <li key={pointIndex} className="flex items-center space-x-2">
                        <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-lg text-muted-foreground">Get started in minutes with our simple 4-step process</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {step.number}
                </div>
                <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary/10 to-primary/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to Secure Your Website?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join thousands of developers protecting their applications
          </p>
          <Link href="/signup">
            <a>
              <Button size="lg" className="glow-orange text-lg px-8 py-4" data-testid="button-start-free-scan-cta">
                Start Your Free Scan
                <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Button>
            </a>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="font-bold gradient-text">CyberGuard AI</span>
              </div>
              <p className="text-sm text-muted-foreground">
                AI-powered security scanning for modern web applications.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-primary transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">API</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Documentation</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">About</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Terms</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Security</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Compliance</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 CyberGuard AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
