import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { updateUserRole } from './actions'
import { 
  Users, 
  Mail,
  Calendar,
  Shield,
  User,
  ArrowRight
} from 'lucide-react'

export default async function AdminUsersPage() {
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

  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  // Get scan counts per user
  const { data: scanCounts } = await supabase
    .from('scans')
    .select('user_id')

  const userScanCounts = scanCounts?.reduce((acc, scan) => {
    acc[scan.user_id] = (acc[scan.user_id] || 0) + 1
    return acc
  }, {} as Record<string, number>) || {}

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Manage Users</h2>
        <p className="text-muted-foreground">
          View and manage all registered users on the platform.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-3xl font-bold text-foreground">{users?.length || 0}</p>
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
                <p className="text-sm text-muted-foreground">Admins</p>
                <p className="text-3xl font-bold text-foreground">
                  {users?.filter(u => u.role === 'admin').length || 0}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-success/10">
                <Shield className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Regular Users</p>
                <p className="text-3xl font-bold text-foreground">
                  {users?.filter(u => u.role === 'user').length || 0}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-info/10">
                <User className="h-6 w-6 text-info" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users List */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">All Users</CardTitle>
          <CardDescription>
            Complete list of registered users with their details
          </CardDescription>
        </CardHeader>
        <CardContent>
          {users && users.length > 0 ? (
            <div className="max-h-[calc(100vh-22rem)] min-h-[320px] space-y-4 overflow-y-auto pr-2">
              {users.map((userProfile) => (
                <div 
                  key={userProfile.id}
                  className="p-4 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-lg font-medium text-primary">
                          {userProfile.full_name?.charAt(0) || userProfile.email?.charAt(0) || 'U'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {userProfile.full_name || 'Unnamed User'}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-4 w-4" />
                          <span>{userProfile.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="text-sm">
                        <span className="text-muted-foreground">Scans: </span>
                        <span className="font-medium text-foreground">
                          {userScanCounts[userProfile.id] || 0}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(userProfile.created_at).toLocaleDateString()}</span>
                      </div>

                      <Badge 
                        variant={userProfile.role === 'admin' ? 'default' : 'secondary'}
                        className={userProfile.role === 'admin' ? 'bg-primary' : ''}
                      >
                        {userProfile.role === 'admin' ? (
                          <Shield className="h-3 w-3 mr-1" />
                        ) : (
                          <User className="h-3 w-3 mr-1" />
                        )}
                        {userProfile.role}
                      </Badge>

                      {userProfile.id !== user.id ? (
                        <form action={updateUserRole}>
                          <input type="hidden" name="userId" value={userProfile.id} />
                          <input
                            type="hidden"
                            name="role"
                            value={userProfile.role === 'admin' ? 'user' : 'admin'}
                          />
                          <Button variant="outline" size="sm" type="submit">
                            {userProfile.role === 'admin' ? 'Make User' : 'Make Admin'}
                          </Button>
                        </form>
                      ) : (
                        <Badge variant="outline">You</Badge>
                      )}

                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dashboard/admin/scans?user=${userProfile.id}`}>
                          Scans
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <Users className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No users yet</h3>
              <p className="text-muted-foreground">
                Users will appear here once they register.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
