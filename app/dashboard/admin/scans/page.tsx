import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Scan, 
  ArrowRight,
  Calendar,
  Clock,
  User,
  Activity,
  CheckCircle2,
  XCircle
} from 'lucide-react'

export default async function AdminScansPage({
  searchParams,
}: {
  searchParams?: Promise<{ user?: string }>
}) {
  const params = await searchParams
  const userFilter = params?.user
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

  const { data: selectedUser } = userFilter
    ? await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', userFilter)
        .single()
    : { data: null }

  let scansQuery = supabase
    .from('scans')
    .select(`
      *,
      profiles (full_name, email)
    `)
    .order('created_at', { ascending: false })

  if (userFilter) {
    scansQuery = scansQuery.eq('user_id', userFilter)
  }

  const { data: scans } = await scansQuery

  // Get scan stats
  let totalScansQuery = supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })

  let completedScansQuery = supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'completed')

  let runningScansQuery = supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'running')

  let failedScansQuery = supabase
    .from('scans')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'failed')

  if (userFilter) {
    totalScansQuery = totalScansQuery.eq('user_id', userFilter)
    completedScansQuery = completedScansQuery.eq('user_id', userFilter)
    runningScansQuery = runningScansQuery.eq('user_id', userFilter)
    failedScansQuery = failedScansQuery.eq('user_id', userFilter)
  }

  const [
    { count: totalScans },
    { count: completedScans },
    { count: runningScans },
    { count: failedScans },
  ] = await Promise.all([
    totalScansQuery,
    completedScansQuery,
    runningScansQuery,
    failedScansQuery,
  ])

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

  const getScanTypeBadge = (type: string) => {
    switch (type) {
      case 'full':
        return <Badge variant="outline" className="border-primary text-primary">Full Scan</Badge>
      case 'nmap':
        return <Badge variant="outline">Nmap</Badge>
      case 'nikto':
        return <Badge variant="outline">Nikto</Badge>
      case 'nuclei':
        return <Badge variant="outline">Nuclei</Badge>
      default:
        return <Badge variant="outline">{type}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">All Scans</h2>
          <p className="text-muted-foreground">
            {userFilter
              ? `Showing scans for ${selectedUser?.full_name || selectedUser?.email || 'selected user'}.`
              : 'Monitor and manage all vulnerability scans across the platform.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {userFilter && (
            <Button variant="outline" asChild>
              <Link href="/dashboard/admin/scans">Clear Filter</Link>
            </Button>
          )}
          <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Link href="/dashboard/scan">
              <Scan className="mr-2 h-4 w-4" />
              New Scan
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-foreground">{totalScans || 0}</p>
            <p className="text-sm text-muted-foreground">Total Scans</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-success">{completedScans || 0}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-info">{runningScans || 0}</p>
            <p className="text-sm text-muted-foreground">Running</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-destructive">{failedScans || 0}</p>
            <p className="text-sm text-muted-foreground">Failed</p>
          </CardContent>
        </Card>
      </div>

      {/* Scans List */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Scan History</CardTitle>
          <CardDescription>
            Complete list of all vulnerability scans
          </CardDescription>
        </CardHeader>
        <CardContent>
          {scans && scans.length > 0 ? (
            <div className="max-h-[calc(100vh-24rem)] min-h-[320px] space-y-4 overflow-y-auto pr-2">
              {scans.map((scan) => (
                <div 
                  key={scan.id}
                  className="p-4 rounded-lg bg-secondary/50 border border-border hover:border-primary/50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-foreground">{scan.target_url}</h3>
                        {getScanTypeBadge(scan.scan_type)}
                        {getStatusBadge(scan.status)}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          <span>{scan.profiles?.full_name || scan.profiles?.email || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(scan.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{new Date(scan.created_at).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/dashboard/reports/${scan.id}`}>
                        View Report
                        <ArrowRight className="ml-2 h-4 w-4" />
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
                Scans will appear here once users start scanning.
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
    </div>
  )
}
