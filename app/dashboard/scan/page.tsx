'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Network, 
  Bug, 
  Terminal, 
  Scan, 
  Loader2, 
  AlertCircle,
  Zap,
  Radar,
  ShieldAlert,
  Globe2
} from 'lucide-react'

type ScanType = 'nmap' | 'nikto' | 'nuclei' | 'openvas' | 'nessus' | 'passive' | 'full'

export default function ScanPage() {
  const [targetUrl, setTargetUrl] = useState('')
  const [scanType, setScanType] = useState<ScanType>('full')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // Validate URL
    if (!targetUrl.trim()) {
      setError('Please enter a target URL or IP address')
      setLoading(false)
      return
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setError('You must be logged in to run scans')
        setLoading(false)
        return
      }

      // Create scan record
      const { data: scan, error: scanError } = await supabase
        .from('scans')
        .insert({
          user_id: user.id,
          target_url: targetUrl,
          scan_type: scanType,
          status: 'pending',
        })
        .select()
        .single()

      if (scanError) {
        setError(scanError.message)
        setLoading(false)
        return
      }

      // Trigger the scan via API
      const response = await fetch('/api/scan/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          scanId: scan.id,
          targetUrl,
          scanType,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || 'Failed to start scan')
        setLoading(false)
        return
      }

      // Redirect to the scan details page
      router.push(`/dashboard/reports/${scan.id}`)
    } catch (err) {
      setError('An unexpected error occurred')
      setLoading(false)
    }
  }

  const scanOptions = [
    {
      value: 'nmap' as ScanType,
      label: 'Nmap Scan',
      description: 'Port scanning and service detection',
      icon: Network,
    },
    {
      value: 'nikto' as ScanType,
      label: 'Nikto Scan',
      description: 'Web server vulnerability scanner',
      icon: Bug,
    },
    {
      value: 'nuclei' as ScanType,
      label: 'Nuclei Scan',
      description: 'Template-based vulnerability detection',
      icon: Terminal,
    },
    {
      value: 'openvas' as ScanType,
      label: 'OpenVAS',
      description: 'Authenticated vulnerability assessment connector',
      icon: Radar,
    },
    {
      value: 'nessus' as ScanType,
      label: 'Nessus',
      description: 'Commercial scanner import and enrichment workflow',
      icon: ShieldAlert,
    },
    {
      value: 'passive' as ScanType,
      label: 'Passive Enum',
      description: 'DNS, headers, TLS, and public metadata checks',
      icon: Globe2,
    },
    {
      value: 'full' as ScanType,
      label: 'Full Scan',
      description: 'Run active and passive collection for broad coverage',
      icon: Zap,
    },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">New Vulnerability Scan</h2>
        <p className="text-muted-foreground">
          Enter a target URL or IP address and select scanning options.
        </p>
      </div>

      <form onSubmit={handleStartScan} className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Target</CardTitle>
            <CardDescription>
              Enter the URL or IP address you want to scan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="target" className="text-foreground">Target URL / IP</Label>
              <Input
                id="target"
                type="text"
                placeholder="https://example.com or 192.168.1.1"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                required
              />
              <p className="text-xs text-muted-foreground">
                Make sure you have permission to scan the target.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Scan Type</CardTitle>
            <CardDescription>
              Choose which security tools to run
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={scanType}
              onValueChange={(value) => setScanType(value as ScanType)}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {scanOptions.map((option) => (
                <div key={option.value}>
                  <RadioGroupItem
                    value={option.value}
                    id={option.value}
                    className="peer sr-only"
                  />
                  <Label
                    htmlFor={option.value}
                    className="flex items-start gap-4 p-4 rounded-lg border-2 border-border bg-input cursor-pointer hover:bg-secondary transition-colors peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10"
                  >
                    <div className="p-2 rounded-lg bg-primary/10">
                      <option.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{option.label}</p>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </div>
                  </Label>
              </div>
            ))}
            </RadioGroup>
            <div className="mt-4 rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
              Active scanners send traffic to the target. Passive enumeration focuses on externally visible metadata. OpenVAS and Nessus require backend credentials before live jobs can run.
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 p-4 rounded-lg bg-warning/10 border border-warning/20">
              <AlertCircle className="h-5 w-5 text-warning flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-foreground">Important Notice</p>
                <p className="text-muted-foreground">
                  Only scan systems you own or have explicit permission to test. 
                  Unauthorized scanning may be illegal.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          disabled={loading}
          size="lg"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Starting Scan...
            </>
          ) : (
            <>
              <Scan className="mr-2 h-5 w-5" />
              Start Scan
            </>
          )}
        </Button>
      </form>
    </div>
  )
}
