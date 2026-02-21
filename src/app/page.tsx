'use client'
import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function Migrator() {
  const searchParams = useSearchParams()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [usageCount, setUsageCount] = useState(0)
  const [unlocked, setUnlocked] = useState(false)

  useEffect(() => {
    const count = parseInt(localStorage.getItem('migration_count') || '0')
    const paid = localStorage.getItem('migration_paid') === 'true'
    setUsageCount(count)
    setUnlocked(paid)

    // Handle return from Stripe
    if (searchParams.get('paid') === 'true') {
      localStorage.setItem('migration_paid', 'true')
      setUnlocked(true)
    }
  }, [searchParams])

  const canMigrate = unlocked || usageCount < 1

  const migrate = async () => {
    if (!input.trim() || !canMigrate) return
    setLoading(true)
    setError('')
    setOutput('')
    try {
      const res = await fetch('/api/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: input }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Migration failed')
      setOutput(data.migrated)
      const newCount = usageCount + 1
      localStorage.setItem('migration_count', String(newCount))
      setUsageCount(newCount)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const checkout = async () => {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ origin: window.location.origin }),
    })
    const data = await res.json()
    if (data.url) window.location.href = data.url
  }

  const copy = () => {
    navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <main className="min-h-screen max-w-5xl mx-auto px-6 py-16">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 bg-red-950 border border-red-800 text-red-300 text-sm px-4 py-2 rounded-full mb-6">
          ⚠️ OpenAI Assistants API sunsets August 26, 2026
        </div>
        <h1 className="text-5xl font-bold mb-4 tracking-tight">
          Migrate to Responses API
          <span className="text-zinc-500"> in seconds</span>
        </h1>
        <p className="text-zinc-400 text-xl max-w-2xl mx-auto">
          Paste your Assistants API code. Get production-ready Responses API code back instantly — with explanations for every change.
        </p>
        {!unlocked && (
          <p className="text-zinc-500 text-sm mt-3">
            ✓ First migration free · $9 one-time for unlimited
          </p>
        )}
        {unlocked && (
          <p className="text-green-500 text-sm mt-3">✓ Unlimited migrations unlocked</p>
        )}
      </div>

      {/* Paywall */}
      {!canMigrate && (
        <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-8 text-center mb-8">
          <div className="text-4xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold mb-2">You&apos;ve used your free migration</h2>
          <p className="text-zinc-400 mb-6">Unlock unlimited migrations for a one-time $9 payment.</p>
          <button
            onClick={checkout}
            className="bg-white text-black font-semibold py-3 px-8 rounded-xl hover:bg-zinc-100 transition-colors"
          >
            Unlock unlimited — $9
          </button>
          <p className="text-zinc-600 text-xs mt-4">One-time payment. No subscription. No BS.</p>
        </div>
      )}

      {/* Editor */}
      <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 ${!canMigrate ? 'opacity-40 pointer-events-none' : ''}`}>
        <div>
          <label className="block text-sm text-zinc-500 mb-2 font-medium">
            Your Assistants API code
          </label>
          <textarea
            className="w-full h-96 bg-zinc-900 border border-zinc-700 rounded-xl p-4 font-mono text-sm text-zinc-200 resize-none focus:outline-none focus:border-zinc-500 placeholder-zinc-600"
            placeholder={`// Paste your Assistants API code here\nconst assistant = await openai.beta.assistants.create({...});\nconst thread = await openai.beta.threads.create();\nconst run = await openai.beta.threads.runs.createAndPoll(...);`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-500 mb-2 font-medium">
            Responses API equivalent
          </label>
          <div className="relative h-96 bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
            {output ? (
              <>
                <pre className="p-4 font-mono text-sm text-green-300 overflow-auto h-full whitespace-pre-wrap">{output}</pre>
                <button
                  onClick={copy}
                  className="absolute top-3 right-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs px-3 py-1.5 rounded-lg transition-colors"
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-zinc-600 text-sm">
                {loading ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-6 h-6 border-2 border-zinc-600 border-t-zinc-300 rounded-full animate-spin" />
                    <span>Migrating...</span>
                  </div>
                ) : (
                  'Migrated code will appear here'
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-950 border border-red-800 text-red-300 rounded-xl p-4 mb-4 text-sm">
          {error}
        </div>
      )}

      {canMigrate && (
        <button
          onClick={migrate}
          disabled={loading || !input.trim()}
          className="w-full bg-white text-black font-semibold py-4 rounded-xl text-lg hover:bg-zinc-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? 'Migrating...' : usageCount === 0 ? '→ Migrate free' : '→ Migrate to Responses API'}
        </button>
      )}

      {/* How it works */}
      <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { step: '1', title: 'Paste your code', desc: 'Any Assistants API code — threads, runs, messages, tool calls, file search.' },
          { step: '2', title: 'We analyze it', desc: 'Claude maps every API call to its Responses API equivalent and explains each change.' },
          { step: '3', title: 'Ship it', desc: 'Copy the output, drop it in your codebase. Done before lunch.' },
        ].map(({ step, title, desc }) => (
          <div key={step} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <div className="text-3xl font-bold text-zinc-700 mb-3">{step}</div>
            <div className="font-semibold mb-2">{title}</div>
            <div className="text-zinc-500 text-sm">{desc}</div>
          </div>
        ))}
      </div>

      <div className="mt-16 text-center text-zinc-600 text-sm">
        Built for the ~600,000 projects on the Assistants API. The deadline is closer than you think.
      </div>
    </main>
  )
}

export default function Home() {
  return (
    <Suspense>
      <Migrator />
    </Suspense>
  )
}
