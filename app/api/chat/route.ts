import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { answerFromReport } from '@/lib/security/reporting'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { question, scanId } = await request.json()

    if (!question || typeof question !== 'string') {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 })
    }

    let query = supabase
      .from('scan_results')
      .select('*, scan_id!inner(id, user_id, target_url, status)')
      .eq('scan_id.user_id', user.id)

    if (scanId && scanId !== 'all') {
      query = query.eq('scan_id', scanId)
    }

    const { data: results, error } = await query.order('cvss_score', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const answer = answerFromReport(question, results || [])

    return NextResponse.json({
      answer,
      sourceCount: results?.length || 0,
      mode: 'defensive-rag',
    })
  } catch (error) {
    console.error('[chat] assistant error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
