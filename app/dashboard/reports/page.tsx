import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Scan, 
  ArrowRight,
  FileText,
  Calendar,
  Clock,
  AlertTriangle
} from 'lucide-react'

export default async function ReportsPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'admin'

  const scansQuery = isAdmin
    ? supabase
        .from('scans')
        .select(`
          *,
          profiles (full_name, email)
        `)
        .order('created_at', { ascending: false })
    : supabase
        .from('scans')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

  const { data: scans, error: scansError } = await scansQuery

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
          <h2 className="text-2xl font-bold text-foreground">Scan Reports</h2>
          <p className="text-muted-foreground">
            {isAdmin
              ? 'View reports from every user on the platform.'
              : 'View and manage all your vulnerability scan reports.'}
          </p>
        </div>
        <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Link href="/dashboard/scan">
            <Scan className="mr-2 h-4 w-4" />
            New Scan
          </Link>
        </Button>
      </div>

      {scansError ? (
        <Card className="bg-card border-border">
          <CardContent className="pt-12 pb-12">
            <div className="text-center">
              <div className="p-4 rounded-full bg-destructive/10 w-fit mx-auto mb-4">
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Could not load reports</h3>
              <p className="text-muted-foreground">{scansError.message}</p>
            </div>
          </CardContent>
        </Card>
      ) : scans && scans.length > 0 ? (
        <div className="max-h-[calc(100vh-14rem)] overflow-y-auto pr-2">
          <div className="grid gap-4">
          {scans.map((scan) => (
            <Card key={scan.id} className="bg-card border-border hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <FileText className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-lg">{scan.target_url}</h3>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        {getScanTypeBadge(scan.scan_type)}
                        {getStatusBadge(scan.status)}
                        {isAdmin && (
                          <Badge variant="secondary">
                            {scan.profiles?.full_name || scan.profiles?.email || 'Unknown user'}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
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
                  </div>
                  <Button variant="outline" asChild>
                    <Link href={`/dashboard/reports/${scan.id}`}>
                      View Report
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>
        </div>
      ) : (
        <Card className="bg-card border-border">
          <CardContent className="pt-12 pb-12">
            <div className="text-center">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <FileText className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No reports yet</h3>
              <p className="text-muted-foreground mb-4">
                Run your first vulnerability scan to generate a report.
              </p>
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/dashboard/scan">
                  <Scan className="mr-2 h-4 w-4" />
                  Start First Scan
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
