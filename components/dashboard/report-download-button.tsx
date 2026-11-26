'use client'

import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'

interface ReportDownloadButtonProps {
  targetUrl: string
}

export function ReportDownloadButton({ targetUrl }: ReportDownloadButtonProps) {
  const handleDownload = () => {
    const previousTitle = document.title
    const safeTarget = targetUrl.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()

    document.title = `securescan-report-${safeTarget || 'scan'}`
    window.print()
    document.title = previousTitle
  }

  return (
    <Button type="button" variant="outline" onClick={handleDownload} className="no-print">
      <Download className="h-4 w-4" />
      Download PDF
    </Button>
  )
}
