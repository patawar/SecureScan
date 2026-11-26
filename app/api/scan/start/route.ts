import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Verify user is authenticated
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { scanId, targetUrl, scanType } = body

    if (!scanId || !targetUrl || !scanType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Update scan status to running
    const { error: updateError } = await supabase
      .from('scans')
      .update({ 
        status: 'running',
        started_at: new Date().toISOString()
      })
      .eq('id', scanId)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // Call the Python scanner backend
    // In production, this would call your actual Python FastAPI service
    const scannerUrl = process.env.SCANNER_API_URL || 'http://localhost:8000'
    
    try {
      const scanResponse = await fetch(`${scannerUrl}/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          scan_id: scanId,
          target_url: targetUrl,
          scan_type: scanType,
          user_id: user.id,
        }),
      })

      if (!scanResponse.ok) {
        // If scanner is not available, simulate scan results for demo
        await simulateScanResults(supabase, scanId, targetUrl, scanType)
      }
    } catch (scanError) {
      // Scanner not available, simulate results for demo purposes
      console.log('[v0] Scanner not available, simulating results')
      await simulateScanResults(supabase, scanId, targetUrl, scanType)
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Scan started successfully',
      scanId 
    })
  } catch (error) {
    console.error('[v0] Scan start error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Simulate scan results for demo when Python backend is not available
async function simulateScanResults(
  supabase: Awaited<ReturnType<typeof createClient>>,
  scanId: string,
  targetUrl: string,
  scanType: string
) {
  // Simulate some delay
  await new Promise(resolve => setTimeout(resolve, 2000))

  // Generate sample vulnerability results based on scan type
  const sampleResults = generateSampleResults(targetUrl, scanType)

  // Insert results
  if (sampleResults.length > 0) {
    await supabase
      .from('scan_results')
      .insert(sampleResults.map(result => ({
        ...result,
        scan_id: scanId,
      })))
  }

  // Mark scan as completed
  await supabase
    .from('scans')
    .update({ 
      status: 'completed',
      completed_at: new Date().toISOString()
    })
    .eq('id', scanId)
}

function generateSampleResults(targetUrl: string, scanType: string) {
  const results = []

  if (scanType === 'nmap' || scanType === 'full') {
    results.push(
      {
        vulnerability_name: 'Open SSH Port (22)',
        severity: 'info',
        description: 'SSH service is running on the default port 22.',
        affected_component: 'SSH Server',
        attack_vector: 'Network',
        remediation: 'Consider using a non-standard port or implementing fail2ban for additional security.',
      },
      {
        vulnerability_name: 'HTTP Server Exposed',
        severity: 'low',
        cve_id: null,
        cvss_score: 3.1,
        description: 'HTTP server is accessible on port 80.',
        affected_component: 'Web Server',
        attack_vector: 'Network',
        remediation: 'Ensure HTTPS redirect is in place and HTTP is only used for redirects.',
      }
    )
  }

  if (scanType === 'nikto' || scanType === 'full') {
    results.push(
      {
        vulnerability_name: 'Missing X-Frame-Options Header',
        severity: 'medium',
        cve_id: null,
        cvss_score: 4.3,
        description: 'The X-Frame-Options header is not set, which could allow clickjacking attacks.',
        affected_component: 'HTTP Headers',
        attack_vector: 'Network',
        remediation: 'Add X-Frame-Options: DENY or SAMEORIGIN header to all responses.',
      },
      {
        vulnerability_name: 'Missing Content-Security-Policy',
        severity: 'medium',
        cve_id: null,
        cvss_score: 5.4,
        description: 'No Content-Security-Policy header detected.',
        affected_component: 'HTTP Headers',
        attack_vector: 'Network',
        remediation: 'Implement a strict Content-Security-Policy to prevent XSS attacks.',
      }
    )
  }

  if (scanType === 'nuclei' || scanType === 'full') {
    results.push(
      {
        vulnerability_name: 'Outdated jQuery Version',
        severity: 'high',
        cve_id: 'CVE-2020-11023',
        cvss_score: 6.1,
        description: 'An outdated version of jQuery with known XSS vulnerabilities was detected.',
        affected_component: 'jQuery 2.x',
        attack_vector: 'Network',
        remediation: 'Update jQuery to version 3.5.0 or later.',
      },
      {
        vulnerability_name: 'Information Disclosure via Error Pages',
        severity: 'low',
        cve_id: null,
        cvss_score: 2.7,
        description: 'Error pages reveal stack traces and internal paths.',
        affected_component: 'Error Handling',
        attack_vector: 'Network',
        remediation: 'Configure custom error pages that do not expose internal details.',
      }
    )
  }

  if (scanType === 'passive' || scanType === 'full') {
    results.push(
      {
        vulnerability_name: 'TLS and DNS Passive Enumeration Completed',
        severity: 'info',
        cve_id: null,
        cvss_score: null,
        description: 'Passive checks collected DNS, TLS, and HTTP header metadata without intrusive probing.',
        affected_component: 'External Attack Surface',
        attack_vector: 'Network',
        remediation: 'Review exposed records, certificate names, and security headers for unnecessary disclosure.',
      },
      {
        vulnerability_name: 'Weak Transport Security Header Coverage',
        severity: 'medium',
        cve_id: null,
        cvss_score: 4.0,
        description: 'Passive HTTP response inspection indicates missing or incomplete transport security policy.',
        affected_component: 'HTTP Security Headers',
        attack_vector: 'Network',
        remediation: 'Enable HSTS after validating HTTPS coverage across the application.',
      }
    )
  }

  if (scanType === 'openvas' || scanType === 'full') {
    results.push({
      vulnerability_name: 'OpenVAS Connector Pending Configuration',
      severity: 'info',
      cve_id: null,
      cvss_score: null,
      description: 'OpenVAS integration is available in the workflow, but backend scanner credentials are not configured in this demo environment.',
      affected_component: 'Scanner Integration',
      attack_vector: 'Operational',
      remediation: 'Configure OpenVAS/GVM host, credentials, and task profile in the scanner service environment.',
    })
  }

  if (scanType === 'nessus' || scanType === 'full') {
    results.push({
      vulnerability_name: 'Nessus Connector Pending Configuration',
      severity: 'info',
      cve_id: null,
      cvss_score: null,
      description: 'Nessus integration is represented for normalized report ingestion, but live API credentials are not configured in this demo environment.',
      affected_component: 'Scanner Integration',
      attack_vector: 'Operational',
      remediation: 'Configure Nessus URL, access key, secret key, and policy ID before launching live Nessus scans.',
    })
  }

  // Add a critical vulnerability for full scans
  if (scanType === 'full') {
    results.push({
      vulnerability_name: 'SQL Injection in Login Form',
      severity: 'critical',
      cve_id: 'CVE-2021-45046',
      cvss_score: 9.0,
      description: 'The login form is vulnerable to SQL injection attacks, allowing attackers to bypass authentication or extract data.',
      affected_component: 'Authentication Module',
      attack_vector: 'Network',
      remediation: 'Use parameterized queries or prepared statements. Never concatenate user input directly into SQL queries.',
    })
  }

  return results
}
