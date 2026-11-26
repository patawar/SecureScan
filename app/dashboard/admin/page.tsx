import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  Scan, 
  AlertTriangle, 
  Shield,
  ArrowRight,
  Activity
} from 'lucide-react'

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  // Verify admin role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  // Get all users count
  const { count: totalUsers } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  // Get all scans count
  const { count: totalScans } = await supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })

  // Get running scans count
  const { count: runningScans } = await supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'running')

  // Get critical vulnerabilities count
  const { count: criticalVulns } = await supabase
    .from('scan_results')
    .select('*', { count: 'exact', head: true })
    .eq('severity', 'critical')

  // Get recent scans. If the profile relationship is blocked/missing, fall back
  // to scan rows so the dashboard still shows report activity.
  const { data: recentScans, error: recentScansError } = await supabase
    .from('scans')
    .select(`
      *,
      profiles (full_name, email)
    `)
    .order('created_at', { ascending: false })
    .limit(5)

  const { data: fallbackRecentScans } = recentScansError
    ? await supabase
        .from('scans')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5)
    : { data: null }

  const displayedRecentScans = recentScans || fallbackRecentScans

  // Get recent users
  const { data: recentUsers } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5)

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
          <h2 className="text-2xl font-bold text-foreground">Admin Dashboard</h2>
          <p className="text-muted-foreground">
            Overview of all users, scans, and security findings.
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
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-3xl font-bold text-foreground">{totalUsers || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Scans</p>
                <p className="text-3xl font-bold text-foreground">{totalScans || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-info/10">
                <Scan className="h-6 w-6 text-info" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Running Scans</p>
                <p className="text-3xl font-bold text-foreground">{runningScans || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-success/10">
                <Activity className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical Issues</p>
                <p className="text-3xl font-bold text-critical">{criticalVulns || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-critical/10">
                <AlertTriangle className="h-6 w-6 text-critical" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Scans */}
        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-foreground">Recent Scans</CardTitle>
              <CardDescription>Latest vulnerability scans across all users</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/admin/scans">
                View all
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {displayedRecentScans && displayedRecentScans.length > 0 ? (
              <div className="max-h-[360px] space-y-4 overflow-y-auto pr-2">
                {displayedRecentScans.map((scan) => (
                  <div 
                    key={scan.id} 
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                  >
                    <div>
                      <p className="font-medium text-foreground text-sm">{scan.target_url}</p>
                      <p className="text-xs text-muted-foreground">
                        {scan.profiles?.full_name || scan.profiles?.email || 'Unknown user'} • {new Date(scan.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {getStatusBadge(scan.status)}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No scans yet</p>
            )}
          </CardContent>
        </Card>

        {/* Recent Users */}
        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-foreground">Recent Users</CardTitle>
              <CardDescription>Newly registered users</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/admin/users">
                View all
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentUsers && recentUsers.length > 0 ? (
              <div className="max-h-[360px] space-y-4 overflow-y-auto pr-2">
                {recentUsers.map((user) => (
                  <div 
                    key={user.id} 
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-medium text-primary">
                          {user.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">{user.full_name || 'Unnamed'}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                      {user.role}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No users yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="bg-card border-border hover:border-primary/50 transition-colors">
          <CardContent className="pt-6">
            <Link href="/dashboard/admin/users" className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Manage Users</h3>
                <p className="text-sm text-muted-foreground">
                  View and manage all registered users
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground ml-auto" />
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:border-primary/50 transition-colors">
          <CardContent className="pt-6">
            <Link href="/dashboard/admin/scans" className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <Scan className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">All Scans</h3>
                <p className="text-sm text-muted-foreground">
                  Monitor all vulnerability scans
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground ml-auto" />
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:border-primary/50 transition-colors">
          <CardContent className="pt-6">
            <Link href="/dashboard/chat" className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">AI Assistant</h3>
                <p className="text-sm text-muted-foreground">
                  Get security insights and guidance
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
