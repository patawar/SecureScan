'use client'

import { FormEvent, useState } from 'react'
import { Bot, Loader2, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

type Message = {
  role: 'user' | 'assistant'
  content: string
}

const starterQuestions = [
  'Summarize the highest risk vulnerabilities.',
  'Generate possible attack paths from my latest report.',
  'What should I remediate first?',
  'List CVE, CVSS, and reference links.',
]

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Hi! I can help with your scan reports, CVEs, CVSS scores, attack-path hypotheses, and remediation priorities.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ask = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || loading) return

    setMessages((current) => [...current, { role: 'user', content: trimmed }])
    setInput('')
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, scanId: 'all' }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Assistant request failed')
      }

      setMessages((current) => [...current, { role: 'assistant', content: data.answer }])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await ask(input)
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge className="bg-primary/15 text-primary border-primary/25">Defensive RAG</Badge>
            <Badge variant="outline">Report-aware</Badge>
          </div>
          <h2 className="text-2xl font-bold text-foreground">AI Security Assistant</h2>
          <p className="text-muted-foreground">
            Query consolidated scan findings, attack-path hypotheses, CVE references, and remediation guidance.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card className="bg-card border-border">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-foreground">
              <Sparkles className="h-5 w-5 text-primary" />
              Conversation
            </CardTitle>
            <CardDescription>Security-report questions are grounded in your saved scan results.</CardDescription>
          </CardHeader>
          <CardContent className="flex h-[620px] flex-col p-0">
            <div className="flex-1 space-y-4 overflow-auto p-4">
              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Bot className="h-5 w-5 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] whitespace-pre-wrap rounded-lg border px-4 py-3 text-sm leading-6 ${
                      message.role === 'user'
                        ? 'border-primary/30 bg-primary/15 text-foreground'
                        : 'border-border bg-secondary/50 text-foreground'
                    }`}
                  >
                    {message.content}
                  </div>
                  {message.role === 'user' && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
                      <UserRound className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking your question...
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="border-t border-border p-4">
              {error && <p className="mb-3 text-sm text-destructive">{error}</p>}
              <div className="flex gap-3">
                <Textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask about attack paths, CVEs, CVSS scores, or remediation..."
                  className="min-h-12 resize-none bg-input"
                />
                <Button type="submit" disabled={loading || !input.trim()} className="h-12">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Ask Fast
              </CardTitle>
              <CardDescription>Use a prompt template to inspect reports.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {starterQuestions.map((question) => (
                <Button
                  key={question}
                  type="button"
                  variant="outline"
                  className="h-auto w-full justify-start whitespace-normal py-3 text-left"
                  onClick={() => ask(question)}
                >
                  {question}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Scope</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              The assistant provides defensive explanations, prioritization, validation ideas, and remediation guidance for authorized assessments.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
