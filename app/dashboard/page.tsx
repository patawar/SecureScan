import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Scan, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  Shield,
  Activity
} from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  // Check if user is admin, redirect to admin dashboard
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role === 'admin') {
    redirect('/dashboard/admin')
  }

  // Get user's scans
  const { data: scans } = await supabase
    .from('scans')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // Get scan statistics
  const { count: totalScans } = await supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: completedScans } = await supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'completed')

  const { count: runningScans } = await supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'running')

  // Get vulnerability counts
  const { data: vulnData } = await supabase
    .from('scan_results')
    .select('severity, scan_id!inner(user_id)')
    .eq('scan_id.user_id', user.id)

  const criticalCount = vulnData?.filter(v => v.severity === 'critical').length || 0
  const highCount = vulnData?.filter(v => v.severity === 'high').length || 0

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

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Welcome back!</h2>
          <p className="text-muted-foreground">
            {"Here's an overview of your security scans and findings."}
          </p>
        </div>
        <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Link href="/dashboard/scan">
            <Scan className="mr-2 h-4 w-4" />
            New Scan
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Scans</p>
                <p className="text-3xl font-bold text-foreground">{totalScans || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-primary/10">
                <Scan className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Running</p>
                <p className="text-3xl font-bold text-foreground">{runningScans || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-info/10">
                <Activity className="h-6 w-6 text-info" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical Issues</p>
                <p className="text-3xl font-bold text-critical">{criticalCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-critical/10">
                <AlertTriangle className="h-6 w-6 text-critical" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">High Issues</p>
                <p className="text-3xl font-bold text-high">{highCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-high/10">
                <Shield className="h-6 w-6 text-high" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Scans */}
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-foreground">Recent Scans</CardTitle>
            <CardDescription>Your latest vulnerability scans</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/reports">
              View all
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {scans && scans.length > 0 ? (
            <div className="space-y-4">
              {scans.map((scan) => (
                <div 
                  key={scan.id} 
                  className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Scan className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{scan.target_url}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="capitalize">{scan.scan_type}</span>
                        <span>•</span>
                        <span>{new Date(scan.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {getStatusBadge(scan.status)}
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/reports/${scan.id}`}>
                        View
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <Scan className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No scans yet</h3>
              <p className="text-muted-foreground mb-4">
                Start your first vulnerability scan to see results here.
              </p>
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/dashboard/scan">
                  <Scan className="mr-2 h-4 w-4" />
                  Start First Scan
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="bg-card border-border hover:border-primary/50 transition-colors">
          <CardContent className="pt-6">
            <Link href="/dashboard/chat" className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">AI Security Assistant</h3>
                <p className="text-sm text-muted-foreground">
                  Ask questions about vulnerabilities and get remediation guidance
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground ml-auto" />
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:border-primary/50 transition-colors">
          <CardContent className="pt-6">
            <Link href="/dashboard/reports" className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">View All Reports</h3>
                <p className="text-sm text-muted-foreground">
                  Access detailed security reports and vulnerability findings
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground ml-auto" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
