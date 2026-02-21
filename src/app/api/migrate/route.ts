import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `You are an expert at migrating OpenAI Assistants API code to the new Responses API.

The OpenAI Assistants API (openai.beta.assistants, openai.beta.threads, openai.beta.runs) is being sunset on August 26, 2026.
The replacement is the Responses API (openai.responses.create).

Key migration mappings:
- openai.beta.assistants.create() → store instructions in your own code/variables
- openai.beta.threads.create() → no longer needed (stateless)
- openai.beta.threads.messages.create() → pass as "input" in openai.responses.create()
- openai.beta.threads.runs.create() → openai.responses.create({ model, input, tools })
- openai.beta.threads.runs.createAndPoll() → openai.responses.create() with stream or polling
- Tool definitions remain similar but now use "tools" array in responses.create()
- File search: use vector stores via responses API
- Code interpreter: available as a tool in responses API

Output format:
1. First, a brief comment block explaining the key changes made
2. Then the fully migrated code
3. Keep the same logic, just update the API calls
4. Add any necessary imports

Only output the migrated code — no markdown fences, no explanation outside the code comments.`

export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json()

    if (!code || typeof code !== 'string' || code.trim().length === 0) {
      return NextResponse.json({ error: 'No code provided' }, { status: 400 })
    }

    if (code.length > 20000) {
      return NextResponse.json({ error: 'Code too long (max 20,000 characters)' }, { status: 400 })
    }

    const message = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Please migrate the following OpenAI Assistants API code to use the new Responses API:\n\n${code}`,
        },
      ],
    })

    const migrated = message.content[0].type === 'text' ? message.content[0].text : ''

    return NextResponse.json({ migrated })
  } catch (e: unknown) {
    console.error('Migration error:', e)
    return NextResponse.json(
      { error: 'Migration failed. Please try again.' },
      { status: 500 }
    )
  }
}
