export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info' | string

export interface ScanResultLike {
  id?: string
  vulnerability_name: string
  cve_id?: string | null
  cvss_score?: number | null
  severity?: Severity | null
  description?: string | null
  affected_component?: string | null
  attack_vector?: string | null
  remediation?: string | null
}

export interface AttackPathStep {
  title: string
  detail: string
  severity: Severity
}

export interface AttackPath {
  title: string
  likelihood: 'Low' | 'Medium' | 'High'
  impact: 'Low' | 'Medium' | 'High' | 'Critical'
  summary: string
  steps: AttackPathStep[]
  mitigations: string[]
}

const severityRank: Record<string, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
}

export function sortByRisk<T extends ScanResultLike>(results: T[]): T[] {
  return [...results].sort((a, b) => {
    const bSeverity = severityRank[(b.severity || 'info').toLowerCase()] || 0
    const aSeverity = severityRank[(a.severity || 'info').toLowerCase()] || 0
    return bSeverity - aSeverity || Number(b.cvss_score || 0) - Number(a.cvss_score || 0)
  })
}

export function getThreatIntelLinks(result: ScanResultLike) {
  const query = encodeURIComponent(result.cve_id || result.vulnerability_name)

  return [
    result.cve_id
      ? { label: 'NVD', href: `https://nvd.nist.gov/vuln/detail/${result.cve_id}` }
      : { label: 'NVD Search', href: `https://nvd.nist.gov/vuln/search/results?query=${query}` },
    { label: 'ExploitDB', href: `https://www.exploit-db.com/search?cve=${encodeURIComponent(result.cve_id || '')}` },
    { label: 'Rapid7', href: `https://www.rapid7.com/db/?q=${query}` },
  ]
}

export function buildExecutiveSummary(results: ScanResultLike[]) {
  const ranked = sortByRisk(results)
  const critical = ranked.filter((r) => r.severity === 'critical').length
  const high = ranked.filter((r) => r.severity === 'high').length
  const exposedServices = ranked.filter((r) =>
    /open .*port|server exposed|service detected/i.test(r.vulnerability_name),
  )
  const missingHeaders = ranked.filter((r) => /header|content-security-policy|x-frame-options/i.test(r.vulnerability_name))
  const cves = ranked.filter((r) => r.cve_id)

  const priority =
    critical > 0
      ? 'Critical findings require immediate containment and patch planning.'
      : high > 0
        ? 'High-risk findings should be prioritized in the next remediation window.'
        : ranked.length > 0
          ? 'No critical chain is obvious, but hardening items should be tracked.'
          : 'No vulnerabilities were detected in the current scan results.'

  return {
    priority,
    counts: {
      total: ranked.length,
      critical,
      high,
      medium: ranked.filter((r) => r.severity === 'medium').length,
      low: ranked.filter((r) => r.severity === 'low').length,
      info: ranked.filter((r) => r.severity === 'info').length,
      cves: cves.length,
      exposedServices: exposedServices.length,
      missingHeaders: missingHeaders.length,
    },
    topFindings: ranked.slice(0, 3),
  }
}

export function generateAttackPaths(results: ScanResultLike[]): AttackPath[] {
  const ranked = sortByRisk(results)
  const paths: AttackPath[] = []
  const criticalOrHigh = ranked.filter((r) => ['critical', 'high'].includes((r.severity || '').toLowerCase()))
  const exposed = ranked.filter((r) => /open .*port|http server exposed|service detected|directory listing/i.test(r.vulnerability_name))
  const webWeaknesses = ranked.filter((r) => /sql injection|xss|jquery|content-security-policy|error pages|directory listing/i.test(r.vulnerability_name))

  if (criticalOrHigh.length > 0) {
    const lead = criticalOrHigh[0]
    paths.push({
      title: `Internet-facing compromise via ${lead.affected_component || lead.vulnerability_name}`,
      likelihood: lead.severity === 'critical' ? 'High' : 'Medium',
      impact: lead.severity === 'critical' ? 'Critical' : 'High',
      summary:
        'A remote attacker could focus on the highest-risk exposed issue, then use nearby configuration weaknesses to increase impact. Treat this as a defensive prioritization path, not an exploitation playbook.',
      steps: [
        {
          title: 'Initial exposure',
          detail: `${lead.vulnerability_name}${lead.cve_id ? ` (${lead.cve_id})` : ''} is reachable over ${lead.attack_vector || 'the network'}.`,
          severity: lead.severity || 'high',
        },
        ...webWeaknesses.slice(0, 2).map((finding) => ({
          title: 'Weakness correlation',
          detail: `${finding.vulnerability_name} on ${finding.affected_component || 'the target'} may make discovery, client-side abuse, or data exposure easier.`,
          severity: finding.severity || 'medium',
        })),
      ],
      mitigations: [
        lead.remediation || 'Patch or isolate the affected component.',
        'Restrict exposure with firewall, WAF, VPN, or allow-listing where possible.',
        'Retest after remediation and keep evidence in the report.',
      ],
    })
  }

  if (exposed.length > 0 && webWeaknesses.length > 0) {
    paths.push({
      title: 'Reconnaissance to web application weakness chain',
      likelihood: 'Medium',
      impact: criticalOrHigh.length > 0 ? 'High' : 'Medium',
      summary:
        'Open services and web misconfigurations can be chained during reconnaissance to identify sensitive components and weak browser-side controls.',
      steps: [
        ...exposed.slice(0, 2).map((finding) => ({
          title: 'Service discovery',
          detail: `${finding.vulnerability_name} identifies ${finding.affected_component || 'an exposed component'} as reachable.`,
          severity: finding.severity || 'info',
        })),
        ...webWeaknesses.slice(0, 2).map((finding) => ({
          title: 'Application hardening gap',
          detail: `${finding.vulnerability_name} increases the need for patching, secure headers, and configuration review.`,
          severity: finding.severity || 'medium',
        })),
      ],
      mitigations: [
        'Remove unnecessary external services and document required exposure.',
        'Apply secure response headers and disable verbose errors or directory indexing.',
        'Validate controls with a follow-up authenticated scan if available.',
      ],
    })
  }

  if (paths.length === 0 && ranked.length > 0) {
    paths.push({
      title: 'Standalone remediation path',
      likelihood: 'Low',
      impact: ranked[0].severity === 'medium' ? 'Medium' : 'Low',
      summary: 'The findings appear more like isolated hardening items than a clear chain.',
      steps: ranked.slice(0, 3).map((finding) => ({
        title: finding.vulnerability_name,
        detail: finding.description || `Review ${finding.affected_component || 'the affected component'}.`,
        severity: finding.severity || 'info',
      })),
      mitigations: ranked.slice(0, 3).map((finding) => finding.remediation || 'Track and remediate this finding.'),
    })
  }

  return paths
}

function isGreeting(question: string) {
  return /^(hi|hello|hey|namaste|yo|thanks|thank you)\b[!. ]*$/i.test(question.trim())
}

function isReportQuestion(question: string) {
  return /\b(scan|report|finding|vulnerab\w*|risk|severity|critical|high|medium|low|info|cve|cvss|nvd|exploit\w*|rapid7|attack|path|chain|remed\w*|fix\w*|patch\w*|mitigat\w*|header|port|service|target|sql|xss|jquery|tls|dns|http|https|nikto|nmap|nuclei|openvas|nessus)\b/i.test(
    question,
  )
}

export function answerFromReport(question: string, results: ScanResultLike[]) {
  const normalizedQuestion = question.toLowerCase()
  const ranked = sortByRisk(results)
  const summary = buildExecutiveSummary(ranked)
  const paths = generateAttackPaths(ranked)
  const matching = ranked.filter((result) => {
    const haystack = [
      result.vulnerability_name,
      result.cve_id,
      result.severity,
      result.description,
      result.affected_component,
      result.remediation,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return normalizedQuestion
      .split(/\W+/)
      .filter((word) => word.length > 3)
      .some((word) => haystack.includes(word))
  })

  if (isGreeting(question)) {
    return 'Hi! Ask me about your scan findings, CVEs, CVSS scores, attack paths, or remediation priorities.'
  }

  if (!isReportQuestion(question) && matching.length === 0) {
    return [
      'I am tuned for your security scan reports, so I do not have enough context to answer that from the saved findings.',
      'Try asking about highest risks, CVEs, CVSS scores, attack paths, affected components, or what to fix first.',
    ].join('\n')
  }

  if (/attack path|chain|kill chain|pivot|route/.test(normalizedQuestion)) {
    return [
      `I found ${paths.length} defensive attack-path ${paths.length === 1 ? 'hypothesis' : 'hypotheses'} from this report.`,
      ...paths.map(
        (path, index) =>
          `${index + 1}. ${path.title}: ${path.summary} Likelihood: ${path.likelihood}. Impact: ${path.impact}. Mitigate by ${path.mitigations.join(' ')}`,
      ),
    ].join('\n\n')
  }

  if (/remed|fix|patch|mitigat/.test(normalizedQuestion)) {
    const focus = matching.length > 0 ? matching : ranked.slice(0, 5)
    return [
      'Recommended remediation order:',
      ...focus.map(
        (result, index) =>
          `${index + 1}. ${result.vulnerability_name}: ${result.remediation || 'Patch, reconfigure, or isolate the affected component.'}`,
      ),
    ].join('\n')
  }

  if (/cve|cvss|reference|nvd|exploitdb|rapid7/.test(normalizedQuestion)) {
    const focus = (matching.length > 0 ? matching : ranked).filter((result) => result.cve_id).slice(0, 5)
    if (focus.length === 0) {
      return 'I do not see CVE IDs in the current report. For non-CVE findings, use the report details and scanner references to validate configuration impact.'
    }

    return [
      'CVE references in this report:',
      ...focus.map((result) => {
        const links = getThreatIntelLinks(result)
          .map((link) => `${link.label}: ${link.href}`)
          .join(' | ')
        return `- ${result.cve_id} (${result.vulnerability_name}, CVSS ${result.cvss_score || 'unknown'}): ${links}`
      }),
    ].join('\n')
  }

  const focus = matching.length > 0 ? matching.slice(0, 4) : summary.topFindings
  return [
    summary.priority,
    `Report context: ${summary.counts.total} findings, ${summary.counts.critical} critical, ${summary.counts.high} high, ${summary.counts.cves} with CVE IDs.`,
    'Most relevant findings:',
    ...focus.map(
      (result) =>
        `- ${result.vulnerability_name} (${result.severity || 'unknown'}${result.cvss_score ? `, CVSS ${result.cvss_score}` : ''}): ${result.description || 'No description provided.'}`,
    ),
  ].join('\n')
}
