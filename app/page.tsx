import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { 
  Shield, 
  Scan, 
  Bot, 
  FileWarning, 
  ChevronRight, 
  Terminal, 
  Network, 
  Bug,
  Zap,
  Lock,
  BarChart3
} from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold text-foreground">SecureScan AI</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
              Features
            </Link>
            <Link href="#tools" className="text-muted-foreground hover:text-foreground transition-colors">
              Tools
            </Link>
            <Link href="#how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">
              How It Works
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/auth/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/auth/sign-up">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-32">
        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm mb-8">
            <Zap className="h-4 w-4" />
            <span>AI-Powered Vulnerability Detection</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6 text-balance max-w-4xl mx-auto">
            Secure Your Applications with{' '}
            <span className="text-primary">AI-Driven Scanning</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 text-pretty">
            Comprehensive vulnerability scanning powered by Nmap, Nikto, and Nuclei. 
            Get instant CVE insights, CVSS scores, and AI-guided remediation.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/auth/sign-up">
                Start Scanning Free
                <ChevronRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#how-it-works">
                Watch Demo
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need for Security
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A complete security platform with integrated scanning tools, AI assistance, and comprehensive reporting.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Scan,
                title: 'Multi-Tool Scanning',
                description: 'Integrate Nmap, Nikto, and Nuclei for comprehensive vulnerability assessment in one platform.'
              },
              {
                icon: Bot,
                title: 'AI Security Assistant',
                description: 'Get instant answers about vulnerabilities, remediation steps, and security best practices.'
              },
              {
                icon: FileWarning,
                title: 'CVE Intelligence',
                description: 'Automatic CVE identification with CVSS scores, severity ratings, and attack vectors.'
              },
              {
                icon: BarChart3,
                title: 'Visual Reports',
                description: 'Generate comprehensive security reports with charts, trends, and actionable insights.'
              },
              {
                icon: Lock,
                title: 'Role-Based Access',
                description: 'Admin and user roles with granular permissions for team security management.'
              },
              {
                icon: Zap,
                title: 'Real-Time Results',
                description: 'Watch scan results stream in real-time with live progress updates.'
              }
            ].map((feature, index) => (
              <div 
                key={index}
                className="p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition-colors"
              >
                <div className="p-3 rounded-lg bg-primary/10 w-fit mb-4">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tools Section */}
      <section id="tools" className="py-20 border-t border-border bg-card/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Integrated Security Tools
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Industry-standard security tools working together to provide comprehensive coverage.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 rounded-xl bg-card border border-border text-center">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-6">
                <Network className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Nmap</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Network exploration and port scanning. Discover open ports, services, and potential entry points.
              </p>
              <ul className="text-sm text-left space-y-2">
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Port scanning
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Service detection
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  OS fingerprinting
                </li>
              </ul>
            </div>

            <div className="p-8 rounded-xl bg-card border border-border text-center">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-6">
                <Bug className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Nikto</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Web server vulnerability scanner. Detect misconfigurations, dangerous files, and security issues.
              </p>
              <ul className="text-sm text-left space-y-2">
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Web vulnerabilities
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Misconfigurations
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Outdated software
                </li>
              </ul>
            </div>

            <div className="p-8 rounded-xl bg-card border border-border text-center">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-6">
                <Terminal className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Nuclei</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Template-based vulnerability scanner. Fast and customizable with thousands of community templates.
              </p>
              <ul className="text-sm text-left space-y-2">
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  CVE detection
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Custom templates
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Fast scanning
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Get started in minutes with our simple three-step process.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Enter Target',
                description: 'Input your target URL or IP address and select the scanning tools you want to use.'
              },
              {
                step: '02',
                title: 'Run Scan',
                description: 'Our platform runs comprehensive security scans using Nmap, Nikto, and Nuclei.'
              },
              {
                step: '03',
                title: 'Get Results',
                description: 'Review detailed findings with CVE IDs, CVSS scores, and AI-powered remediation guidance.'
              }
            ].map((item, index) => (
              <div key={index} className="text-center">
                <div className="text-5xl font-bold text-primary/20 mb-4">{item.step}</div>
                <h3 className="text-xl font-bold text-foreground mb-3">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center p-12 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Ready to Secure Your Applications?
            </h2>
            <p className="text-muted-foreground mb-8">
              Start scanning your applications for vulnerabilities today. Free to get started.
            </p>
            <Button size="lg" asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/auth/sign-up">
                Get Started Now
                <ChevronRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <span className="font-semibold text-foreground">SecureScan AI</span>
            </div>
            <p className="text-sm text-muted-foreground">
              2024 SecureScan AI. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
