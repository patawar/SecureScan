'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { 
  Shield, 
  LayoutDashboard, 
  Scan, 
  FileText, 
  MessageSquare, 
  Users,
  Settings
} from 'lucide-react'

interface Profile {
  id: string
  email: string | null
  full_name: string | null
  role: 'user' | 'admin'
}

interface DashboardSidebarProps {
  profile: Profile | null
}

export function DashboardSidebar({ profile }: DashboardSidebarProps) {
  const pathname = usePathname()
  const isAdmin = profile?.role === 'admin'

  const userLinks = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/scan', label: 'New Scan', icon: Scan },
    { href: '/dashboard/reports', label: 'Reports', icon: FileText },
    { href: '/dashboard/chat', label: 'AI Assistant', icon: MessageSquare },
  ]

  const adminLinks = [
    { href: '/dashboard/admin', label: 'Admin Overview', icon: LayoutDashboard },
    { href: '/dashboard/admin/users', label: 'Manage Users', icon: Users },
    { href: '/dashboard/admin/scans', label: 'All Scans', icon: Scan },
    { href: '/dashboard/scan', label: 'New Scan', icon: Scan },
    { href: '/dashboard/chat', label: 'AI Assistant', icon: MessageSquare },
  ]

  const links = isAdmin ? adminLinks : userLinks

  return (
    <aside className="w-64 border-r border-border bg-card hidden md:flex flex-col">
      <div className="p-6 border-b border-border">
        <Link href="/" className="flex items-center gap-2">
          <Shield className="h-8 w-8 text-primary" />
          <span className="text-lg font-bold text-foreground">SecureScan AI</span>
        </Link>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => {
          const isActive = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              <link.icon className="h-5 w-5" />
              {link.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <Settings className="h-5 w-5" />
          Settings
        </Link>
      </div>
    </aside>
  )
}
