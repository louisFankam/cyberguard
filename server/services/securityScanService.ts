import { spawn } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink } from 'fs/promises';
import path from 'path';

interface ScanResult {
  tool: string;
  success: boolean;
  data: any;
  error?: string;
  duration: number;
}

interface VulnerabilityFinding {
  id: string;
  tool: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  recommendation: string;
  references?: string[];
  cve?: string;
  cvss?: number;
}

interface ComprehensiveScanResult {
  url: string;
  scanId: string;
  startTime: Date;
  endTime?: Date;
  totalDuration?: number;
  results: {
    nmap?: ScanResult;
    nikto?: ScanResult;
  };
  vulnerabilities: VulnerabilityFinding[];
  summary: {
    totalVulnerabilities: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    infoCount: number;
    riskScore: number;
  };
}

export class SecurityScanService {
  private outputDir: string;

  constructor() {
    this.outputDir = path.join(process.cwd(), 'temp', 'scans');
  }

  private async ensureOutputDir(): Promise<void> {
    try {
      await writeFile(path.join(this.outputDir, '.gitkeep'), '');
    } catch (error) {
      // Directory already exists or was created
    }
  }

  private async executeCommand(command: string, args: string[], timeout: number = 300000): Promise<{ stdout: string; stderr: string; success: boolean }> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      let stdout = '';
      let stderr = '';

      const process = spawn(command, args);

      process.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      const timeoutId = setTimeout(() => {
        process.kill('SIGKILL');
        resolve({
          stdout,
          stderr: `Command timeout after ${timeout}ms`,
          success: false
        });
      }, timeout);

      process.on('close', (code) => {
        clearTimeout(timeoutId);
        resolve({
          stdout,
          stderr,
          success: code === 0
        });
      });

      process.on('error', (error) => {
        clearTimeout(timeoutId);
        resolve({
          stdout,
          stderr: error.message,
          success: false
        });
      });
    });
  }

  private async runNmap(target: string): Promise<ScanResult> {
    const startTime = Date.now();

    try {
      // Extract hostname/IP from URL
      const url = new URL(target);
      const hostname = url.hostname;

      const args = [
        '-sV',           // Service version detection
        '-sC',           // Default script scan
        '-T4',           // Aggressive timing
        '--max-retries', '2',
        '-p', '80,443,8080,8443,3000,8000,5000', // Common web ports
        hostname
      ];

      console.log(`🔍 Running Nmap scan on ${hostname}...`);
      const result = await this.executeCommand('nmap', args, 120000); // 2 minutes timeout

      let parsedData = {};
      if (result.success) {
        // Parse text output directly instead of XML
        parsedData = this.parseNmapTextOutput(result.stdout);
        console.log(`✅ Nmap found ${parsedData.openPorts?.length || 0} open ports`);
      }

      return {
        tool: 'nmap',
        success: result.success,
        data: parsedData,
        error: result.success ? undefined : result.stderr,
        duration: Date.now() - startTime
      };
    } catch (error) {
      console.error('Nmap scan failed:', error);
      return {
        tool: 'nmap',
        success: false,
        data: {},
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime
      };
    }
  }

  private parseNmapTextOutput(output: string): any {
    const result = {
      hostname: '',
      openPorts: [],
      services: [],
      vulnerabilities: []
    };

    const lines = output.split('\n');

    // Extract hostname
    const hostMatch = output.match(/Nmap scan report for ([^\s]+)/);
    if (hostMatch) {
      result.hostname = hostMatch[1];
    }

    // Parse open ports and services
    lines.forEach(line => {
      // Parse port line: "80/tcp open  http    nginx 1.19.0"
      // Handle multiple spaces between service and version
      const portMatch = line.match(/^(\d+)\/(\w+)\s+(\w+)\s+(\w+)(?:\s+(.+))?$/);
      if (portMatch) {
        const port = portMatch[1];
        const protocol = portMatch[2];
        const state = portMatch[3];
        const service = portMatch[4];
        const version = portMatch[5] || '';

        if (state === 'open') {
          result.openPorts.push({
            port: parseInt(port),
            protocol,
            service,
            version: version.trim()
          });

          result.services.push({
            port: parseInt(port),
            service,
            version: version.trim(),
            state
          });
        }
      }
    });

    // Identify potential vulnerabilities from open ports
    result.openPorts.forEach((port: any) => {
      const riskyServices = {
        'telnet': { severity: 'high', description: 'Telnet service detected - unencrypted remote access' },
        'ftp': { severity: 'medium', description: 'FTP service detected - potential for anonymous access' },
        'rsh': { severity: 'high', description: 'RSH service detected - insecure remote shell' },
        'rlogin': { severity: 'high', description: 'Rlogin service detected - insecure remote login' },
        'snmp': { severity: 'medium', description: 'SNMP service detected - potential for information disclosure' },
        'mysql': { severity: 'medium', description: 'MySQL database service detected' },
        'postgresql': { severity: 'medium', description: 'PostgreSQL database service detected' },
        'redis': { severity: 'medium', description: 'Redis service detected - potential unauthorized access' }
      };

      const serviceKey = port.service.toLowerCase();
      if (riskyServices[serviceKey]) {
        result.vulnerabilities.push({
          type: 'open_port',
          severity: riskyServices[serviceKey].severity,
          title: `Port ${port.port}/${port.protocol} open - ${port.service}`,
          description: riskyServices[serviceKey].description,
          recommendation: `Consider securing or disabling ${port.service} service. Use firewall rules to restrict access.`,
          port: port.port,
          service: port.service,
          version: port.version
        });
      }

      // Add web service vulnerabilities for HTTP/HTTPS
      if (serviceKey === 'http' || serviceKey === 'https') {
        // Check for vulnerable web server versions
        if (port.version.includes('nginx')) {
          if (port.version.match(/1\.[0-9]/)) {
            result.vulnerabilities.push({
              type: 'web_vulnerability',
              severity: 'medium',
              title: `Outdated Nginx version detected`,
              description: `Nginx ${port.version} may contain known security vulnerabilities`,
              recommendation: 'Upgrade Nginx to the latest stable version',
              port: port.port,
              service: port.service,
              version: port.version
            });
          }
        }

        // Always add web server information disclosure
        result.vulnerabilities.push({
          type: 'web_vulnerability',
          severity: 'low',
          title: `Web server information disclosure`,
          description: `Server ${port.service} ${port.version} is publicly disclosed`,
          recommendation: 'Hide server version information in HTTP headers',
          port: port.port,
          service: port.service,
          version: port.version
        });

        // Add potential web application scanning point
        result.vulnerabilities.push({
          type: 'web_vulnerability',
          severity: 'info',
          title: `Web service detected on port ${port.port}`,
          description: `HTTP service running on port ${port.port} with ${port.service} ${port.version}`,
          recommendation: 'Perform web application security testing on this service',
          port: port.port,
          service: port.service,
          version: port.version
        });
      }
    });

    return result;
  }

  private async runNikto(target: string): Promise<ScanResult> {
    const startTime = Date.now();

    try {
      const args = [
        '-h', target,
        '-Tuning', '9', // Enable all tests
        '-timeout', '30',
        '-nointeractive'
      ];

      console.log(`🔍 Running Nikto scan on ${target}...`);
      const result = await this.executeCommand('nikto', args, 180000); // 3 minutes timeout

      let parsedData = {};
      if (result.success) {
        // Parse text output directly
        parsedData = this.parseNiktoTextOutput(result.stdout);
        console.log(`✅ Nikto found ${parsedData.vulnerabilities?.length || 0} vulnerabilities`);
      }

      return {
        tool: 'nikto',
        success: result.success,
        data: parsedData,
        error: result.success ? undefined : result.stderr,
        duration: Date.now() - startTime
      };
    } catch (error) {
      console.error('Nikto scan failed:', error);
      return {
        tool: 'nikto',
        success: false,
        data: {},
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime
      };
    }
  }

  private parseNiktoTextOutput(output: string): any {
    const result = {
      target: '',
      vulnerabilities: [],
      summary: {
        totalVulnerabilities: 0,
        errors: 0
      }
    };

    const lines = output.split('\n');

    // Extract target information
    lines.forEach(line => {
      if (line.includes('Target Hostname:')) {
        result.target = line.split('Target Hostname:')[1].trim();
      }
    });

    // Parse vulnerabilities
    lines.forEach(line => {
      // Parse vulnerability lines: "+ /: The anti-clickjacking X-Frame-Options header is not present."
      const vulnMatch = line.match(/^\+\s+([^:]+):\s*(.+)$/);
      if (vulnMatch) {
        const location = vulnMatch[1].trim();
        const description = vulnMatch[2].trim();

        // Categorize and assign severity
        let severity = 'medium';
        let recommendation = '';
        let title = '';

        if (description.includes('X-Frame-Options')) {
          severity = 'low';
          title = 'Missing X-Frame-Options Header';
          recommendation = 'Add X-Frame-Options header to prevent clickjacking attacks';
        } else if (description.includes('X-Content-Type-Options')) {
          severity = 'low';
          title = 'Missing X-Content-Type-Options Header';
          recommendation = 'Add X-Content-Type-Options header to prevent MIME-type sniffing';
        } else if (description.includes('X-XSS-Protection')) {
          severity = 'medium';
          title = 'Missing XSS Protection Header';
          recommendation = 'Add X-XSS-Protection header for XSS filtering';
        } else if (description.includes('Strict-Transport-Security')) {
          severity = 'medium';
          title = 'Missing HSTS Header';
          recommendation = 'Add Strict-Transport-Security header for HTTPS enforcement';
        } else if (description.includes('Content-Security-Policy')) {
          severity = 'medium';
          title = 'Missing Content Security Policy';
          recommendation = 'Implement Content Security Policy to prevent XSS attacks';
        } else if (description.includes('Server:')) {
          severity = 'low';
          title = 'Server Information Disclosure';
          recommendation = 'Hide server version information to reduce attack surface';
        } else if (description.includes('admin') || description.includes('login')) {
          severity = 'high';
          title = 'Potential Admin/Login Page';
          recommendation = 'Secure admin interfaces with authentication and rate limiting';
        } else if (description.includes('directory listing')) {
          severity = 'medium';
          title = 'Directory Listing Enabled';
          recommendation = 'Disable directory listing to prevent information disclosure';
        } else if (description.includes('backup') || description.includes('.bak') || description.includes('.old')) {
          severity = 'high';
          title = 'Backup File Found';
          recommendation = 'Remove backup files from production server';
        } else {
          severity = 'medium';
          title = 'Web Security Issue';
          recommendation = 'Review and address the identified security issue';
        }

        result.vulnerabilities.push({
          type: 'web_vulnerability',
          severity,
          title,
          description,
          recommendation,
          location,
          tool: 'nikto'
        });
      }
    });

    // Extract summary information
    lines.forEach(line => {
      if (line.includes('item(s) reported on remote host')) {
        const match = line.match(/(\d+)\s+item\(s\)\s+reported/);
        if (match) {
          result.summary.totalVulnerabilities = parseInt(match[1]);
        }
      }
      if (line.includes('error(s)')) {
        const match = line.match(/(\d+)\s+error\(s\)/);
        if (match) {
          result.summary.errors = parseInt(match[1]);
        }
      }
    });

    return result;
  }

  private async parseXmlFile(filePath: string): Promise<string> {
    const fs = await import('fs/promises');
    return fs.readFile(filePath, 'utf8');
  }

  private parseNmapResults(nmapData: any): VulnerabilityFinding[] {
    const findings: VulnerabilityFinding[] = [];

    if (!nmapData.vulnerabilities) return findings;

    // Parse vulnerabilities from text-based output
    nmapData.vulnerabilities.forEach((vuln: any, index: number) => {
      findings.push({
        id: `nmap_${index}_${Date.now()}`,
        tool: 'nmap',
        type: vuln.type,
        severity: vuln.severity,
        title: vuln.title,
        description: vuln.description,
        recommendation: vuln.recommendation,
        references: vuln.port ? [`Port ${vuln.port}/${vuln.service || 'tcp'}`] : []
      });
    });

    return findings;
  }

  private parseNiktoResults(niktoData: any): VulnerabilityFinding[] {
    const findings: VulnerabilityFinding[] = [];

    if (!niktoData.vulnerabilities) return findings;

    // Parse vulnerabilities from text-based output
    niktoData.vulnerabilities.forEach((vuln: any, index: number) => {
      findings.push({
        id: `nikto_${index}_${Date.now()}`,
        tool: 'nikto',
        type: vuln.type,
        severity: vuln.severity,
        title: vuln.title,
        description: vuln.description,
        recommendation: vuln.recommendation,
        references: vuln.location ? [vuln.location] : []
      });
    });

    return findings;
  }

  private mapNiktoSeverity(osvdbid: string | undefined): 'critical' | 'high' | 'medium' | 'low' | 'info' {
    if (!osvdbid) return 'info';

    // Map OSVDB IDs to severity (simplified)
    const criticalPatterns = ['SQL injection', 'remote code execution', 'privilege escalation'];
    const highPatterns = ['XSS', 'CSRF', 'directory traversal'];
    const mediumPatterns = ['information disclosure', 'default credentials'];

    if (criticalPatterns.some(pattern => osvdbid.toLowerCase().includes(pattern))) return 'critical';
    if (highPatterns.some(pattern => osvdbid.toLowerCase().includes(pattern))) return 'high';
    if (mediumPatterns.some(pattern => osvdbid.toLowerCase().includes(pattern))) return 'medium';

    return 'low';
  }

  private getNiktoRecommendation(method: string): string {
    const recommendations: { [key: string]: string } = {
      'GET': 'Implement proper input validation and sanitization for all user inputs.',
      'POST': 'Use parameterized queries and validate all form submissions.',
      'XSS': 'Implement Content Security Policy (CSP) and output encoding.',
      'SQL': 'Use parameterized queries or prepared statements to prevent SQL injection.',
      'directory': 'Configure proper directory permissions and disable directory listing.'
    };

    return recommendations[method.toLowerCase()] || 'Review and secure the identified vulnerability according to OWASP guidelines.';
  }

  private getServiceCVE(serviceName: string, version: string): string | undefined {
    // Simplified CVE mapping (in production, use a CVE database)
    const serviceCVEs: { [key: string]: { [version: string]: string } } = {
      'telnet': { 'any': 'CVE-2020-10188' },
      'ftp': { 'vsftpd-2.3.4': 'CVE-2011-2523' },
      'apache': { '2.4.29': 'CVE-2017-15710' }
    };

    return serviceCVEs[serviceName]?.[version] || serviceCVEs[serviceName]?.['any'];
  }

  private calculateRiskScore(vulnerabilities: VulnerabilityFinding[]): number {
    const weights = { critical: 10, high: 7, medium: 4, low: 2, info: 1 };
    return vulnerabilities.reduce((score, vuln) => score + weights[vuln.severity], 0);
  }

  async performComprehensiveScan(target: string, scanId: string): Promise<ComprehensiveScanResult> {
    await this.ensureOutputDir();

    const startTime = new Date();
    const result: ComprehensiveScanResult = {
      url: target,
      scanId,
      startTime,
      results: {},
      vulnerabilities: [],
      summary: {
        totalVulnerabilities: 0,
        criticalCount: 0,
        highCount: 0,
        mediumCount: 0,
        lowCount: 0,
        infoCount: 0,
        riskScore: 0
      }
    };

    try {
      console.log(`🚀 Starting comprehensive security scan for ${target}`);

      // Run Nmap and Nikto in parallel
      const [nmapResult, niktoResult] = await Promise.allSettled([
        this.runNmap(target),
        this.runNikto(target)
      ]);

      // Process Nmap results
      if (nmapResult.status === 'fulfilled') {
        result.results.nmap = nmapResult.value;
        if (nmapResult.value.success) {
          console.log(`📊 Nmap scan raw data:`, JSON.stringify(nmapResult.value.data, null, 2));

          // Use the vulnerabilities directly from the parsed data
          if (nmapResult.value.data && nmapResult.value.data.vulnerabilities) {
            console.log(`📊 Found ${nmapResult.value.data.vulnerabilities.length} Nmap vulnerabilities`);
            result.vulnerabilities.push(...nmapResult.value.data.vulnerabilities);
          } else {
            console.log('⚠️ No Nmap vulnerabilities found in parsed data');
          }
        }
      } else {
        console.error('Nmap scan failed:', nmapResult.reason);
        result.results.nmap = {
          tool: 'nmap',
          success: false,
          data: null,
          error: nmapResult.reason instanceof Error ? nmapResult.reason.message : 'Unknown error',
          duration: 0
        };
      }

      // Process Nikto results
      if (niktoResult.status === 'fulfilled') {
        result.results.nikto = niktoResult.value;
        if (niktoResult.value.success) {
          console.log(`📊 Nikto scan raw data:`, JSON.stringify(niktoResult.value.data, null, 2));

          // Use the vulnerabilities directly from the parsed data
          if (niktoResult.value.data && niktoResult.value.data.vulnerabilities) {
            console.log(`📊 Found ${niktoResult.value.data.vulnerabilities.length} Nikto vulnerabilities`);
            result.vulnerabilities.push(...niktoResult.value.data.vulnerabilities);
          } else {
            console.log('⚠️ No Nikto vulnerabilities found in parsed data');
          }
        }
      } else {
        console.error('Nikto scan failed:', niktoResult.reason);
        result.results.nikto = {
          tool: 'nikto',
          success: false,
          data: null,
          error: niktoResult.reason instanceof Error ? niktoResult.reason.message : 'Unknown error',
          duration: 0
        };
      }

      // Calculate summary
      result.vulnerabilities.forEach(vuln => {
        result.summary.totalVulnerabilities++;
        switch (vuln.severity) {
          case 'critical': result.summary.criticalCount++; break;
          case 'high': result.summary.highCount++; break;
          case 'medium': result.summary.mediumCount++; break;
          case 'low': result.summary.lowCount++; break;
          case 'info': result.summary.infoCount++; break;
        }
      });

      result.summary.riskScore = this.calculateRiskScore(result.vulnerabilities);

    } catch (error) {
      console.error('Comprehensive scan failed:', error);
    } finally {
      result.endTime = new Date();
      result.totalDuration = result.endTime.getTime() - startTime.getTime();
    }

    console.log(`✅ Comprehensive scan completed for ${target}`);
    console.log(`📊 Found ${result.vulnerabilities.length} vulnerabilities (Risk Score: ${result.summary.riskScore})`);

    return result;
  }
}