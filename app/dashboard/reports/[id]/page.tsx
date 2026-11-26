import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft,
  Scan,
  Shield,
  ExternalLink,
  CheckCircle2,
  GitBranch,
  ListChecks,
  DatabaseZap
} from 'lucide-react'
import { ReportDownloadButton } from '@/components/dashboard/report-download-button'
import { buildExecutiveSummary, generateAttackPaths, getThreatIntelLinks } from '@/lib/security/reporting'

export default async function ReportDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  // Get scan details
  const { data: scan, error: scanError } = await supabase
    .from('scans')
    .select('*')
    .eq('id', id)
    .single()

  if (scanError) {
    console.error('[report-detail] Could not load scan', {
      scanId: id,
      userId: user.id,
      error: scanError,
    })
  }

  if (!scan) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" asChild className="no-print">
          <Link href="/dashboard/reports">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to reports
          </Link>
        </Button>
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Report unavailable</CardTitle>
            <CardDescription>
              The report route exists, but this scan could not be loaded from Supabase.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Scan id: <span className="font-mono text-foreground">{id}</span>
            </p>
            <p className="text-muted-foreground">
              Logged-in user id: <span className="font-mono text-foreground">{user.id}</span>
            </p>
            {scanError?.message && (
              <p className="text-muted-foreground">
                Supabase response: <span className="text-foreground">{scanError.message}</span>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // Check if user owns the scan or is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (scan.user_id !== user.id && profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  // Get scan results
  const { data: results } = await supabase
    .from('scan_results')
    .select('*')
    .eq('scan_id', id)
    .order('cvss_score', { ascending: false })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success/20 text-success border-success/30">Completed</Badge>
      case 'running':
        return <Badge className="bg-info/20 text-info border-info/30">Running</Badge>
      case 'pending':
        return <Badge className="bg-warning/20 text-warning border-warning/30">Pending</Badge>
      case 'failed':
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Failed</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const getSeverityBadge = (severity: string | null) => {
    switch (severity) {
      case 'critical':
        return <Badge className="bg-critical text-white">Critical</Badge>
      case 'high':
        return <Badge className="bg-high text-white">High</Badge>
      case 'medium':
        return <Badge className="bg-medium text-foreground">Medium</Badge>
      case 'low':
        return <Badge className="bg-low text-white">Low</Badge>
      case 'info':
        return <Badge className="bg-info text-white">Info</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  // Count vulnerabilities by severity
  const criticalCount = results?.filter(r => r.severity === 'critical').length || 0
  const highCount = results?.filter(r => r.severity === 'high').length || 0
  const mediumCount = results?.filter(r => r.severity === 'medium').length || 0
  const lowCount = results?.filter(r => r.severity === 'low').length || 0
  const infoCount = results?.filter(r => r.severity === 'info').length || 0
  const summary = buildExecutiveSummary(results || [])
  const attackPaths = generateAttackPaths(results || [])

  return (
    <div className="print-report space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="no-print">
            <Link href="/dashboard/reports">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-foreground">Scan Report</h2>
            <p className="text-muted-foreground">{scan.target_url}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ReportDownloadButton targetUrl={scan.target_url} />
          {getStatusBadge(scan.status)}
          <Badge variant="outline" className="capitalize">{scan.scan_type}</Badge>
        </div>
      </div>

      {/* Scan Info */}
      <Card className="bg-card border-border">
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Target</p>
              <p className="font-medium text-foreground">{scan.target_url}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Scan Type</p>
              <p className="font-medium text-foreground capitalize">{scan.scan_type}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Started</p>
              <p className="font-medium text-foreground">
                {scan.started_at ? new Date(scan.started_at).toLocaleString() : 'Pending'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="font-medium text-foreground">
                {scan.completed_at ? new Date(scan.completed_at).toLocaleString() : '-'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Severity Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-critical">{criticalCount}</p>
            <p className="text-sm text-muted-foreground">Critical</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-high">{highCount}</p>
            <p className="text-sm text-muted-foreground">High</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-medium">{mediumCount}</p>
            <p className="text-sm text-muted-foreground">Medium</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-low">{lowCount}</p>
            <p className="text-sm text-muted-foreground">Low</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-info">{infoCount}</p>
            <p className="text-sm text-muted-foreground">Info</p>
          </CardContent>
        </Card>
      </div>

      {/* Consolidated Intelligence */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <ListChecks className="h-5 w-5 text-primary" />
              Consolidated Summary
            </CardTitle>
            <CardDescription>Normalized view across scanner output.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{summary.priority}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-border bg-secondary/40 p-3">
                <p className="text-muted-foreground">CVE Mapped</p>
                <p className="text-2xl font-bold text-foreground">{summary.counts.cves}</p>
              </div>
              <div className="rounded-lg border border-border bg-secondary/40 p-3">
                <p className="text-muted-foreground">Exposed Services</p>
                <p className="text-2xl font-bold text-foreground">{summary.counts.exposedServices}</p>
              </div>
              <div className="rounded-lg border border-border bg-secondary/40 p-3">
                <p className="text-muted-foreground">Header Gaps</p>
                <p className="text-2xl font-bold text-foreground">{summary.counts.missingHeaders}</p>
              </div>
              <div className="rounded-lg border border-border bg-secondary/40 p-3">
                <p className="text-muted-foreground">Total Findings</p>
                <p className="text-2xl font-bold text-foreground">{summary.counts.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <GitBranch className="h-5 w-5 text-primary" />
              Attack Path Model
            </CardTitle>
            <CardDescription>Defensive chain hypotheses generated from report evidence.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {attackPaths.length > 0 ? (
              attackPaths.slice(0, 2).map((path) => (
                <div key={path.title} className="rounded-lg border border-border bg-secondary/40 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-foreground">{path.title}</h4>
                    <Badge variant="outline">Likelihood: {path.likelihood}</Badge>
                    <Badge variant="outline">Impact: {path.impact}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{path.summary}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No attack path can be inferred until findings are available.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Vulnerabilities */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Vulnerabilities Found</CardTitle>
          <CardDescription>
            Detailed list of security issues discovered during the scan
          </CardDescription>
        </CardHeader>
        <CardContent>
          {results && results.length > 0 ? (
            <div className="space-y-4">
              {results.map((result) => (
                <div 
                  key={result.id}
                  className="p-4 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getSeverityBadge(result.severity)}
                        {result.cve_id && (
                          <a 
                            href={`https://nvd.nist.gov/vuln/detail/${result.cve_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline flex items-center gap-1 text-sm"
                          >
                            {result.cve_id}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {getThreatIntelLinks(result).map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-muted-foreground hover:text-primary hover:underline"
                          >
                            {link.label}
                          </a>
                        ))}
                        {result.cvss_score && (
                          <span className="text-sm text-muted-foreground">
                            CVSS: {result.cvss_score}
                          </span>
                        )}
                      </div>
                      <h4 className="font-semibold text-foreground mb-1">
                        {result.vulnerability_name}
                      </h4>
                      {result.description && (
                        <p className="text-sm text-muted-foreground mb-3">
                          {result.description}
                        </p>
                      )}
                      {result.affected_component && (
                        <p className="text-sm">
                          <span className="text-muted-foreground">Affected: </span>
                          <span className="text-foreground">{result.affected_component}</span>
                        </p>
                      )}
                      {result.attack_vector && (
                        <p className="text-sm">
                          <span className="text-muted-foreground">Attack Vector: </span>
                          <span className="text-foreground">{result.attack_vector}</span>
                        </p>
                      )}
                    </div>
                    {result.remediation && (
                      <div className="md:w-1/3 p-3 rounded-lg bg-primary/10 border border-primary/20">
                        <p className="text-sm font-medium text-primary mb-1">Remediation</p>
                        <p className="text-sm text-foreground">{result.remediation}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : scan.status === 'completed' ? (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-success/10 w-fit mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-success" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No vulnerabilities found</h3>
              <p className="text-muted-foreground">
                Great news! No security issues were detected during this scan.
              </p>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-info/10 w-fit mx-auto mb-4">
                <Scan className="h-8 w-8 text-info animate-pulse" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {scan.status === 'running' ? 'Scan in progress...' : 'Scan pending'}
              </h3>
              <p className="text-muted-foreground">
                {scan.status === 'running' 
                  ? 'Results will appear here as they are discovered.'
                  : 'The scan will start shortly.'
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Assistant CTA */}
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <DatabaseZap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Need help understanding these results?</h3>
                <p className="text-sm text-muted-foreground">
                  Ask our AI assistant for detailed explanations and remediation guidance.
                </p>
              </div>
            </div>
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/dashboard/chat">
                Ask AI Assistant
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
