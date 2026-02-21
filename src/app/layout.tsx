import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AssistantsMigrator — Move to OpenAI Responses API before August 2026',
  description: 'Paste your OpenAI Assistants API code and get fully migrated Responses API code in seconds. Free for your first migration.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
