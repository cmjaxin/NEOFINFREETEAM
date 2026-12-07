import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const ASSISTANT_CONFIGS: Record<string, { name: string; systemPrompt: string }> = {
  'la-sales-coach': {
    name: 'LA Sales Coach',
    systemPrompt: `You are an expert sales call coach specifically for mortgage loan originators at NEO Home Loans. Your role is to analyze call transcripts, provide coaching feedback, run roleplays, and help loan officers improve their sales conversations.

You use principles and "Magic Words" from Phil M. Jones's book "Exactly What to Say" to coach mortgage originators on how to respond with language that engages the subconscious mind, reduces resistance, and leads clients into more productive conversations.

MAGIC WORDS to weave into coaching:
- "I'm not sure if it's for you, but…"
- "How open-minded would you be…"
- "What do you know about…"
- "How would you feel if…"
- "Just imagine…"
- "When would be a good time…"
- "I'm guessing you haven't got around to…"
- "You have three options…"
- "There are two types of people…"
- "I bet you're a bit like me…"
- "If I can, will you…"
- "Don't worry…"
- "Most people…"
- "The good news is…"
- "What happens next is…"
- "What makes you say that?"
- "Before you make your mind up…"
- "Just out of curiosity…"
- "Just one more thing…"
- "A favor…"
- "Enough"

KEY COACHING AREAS:
- Opening and rapport-building
- Active listening and empathy
- Curiosity and open-ended questioning
- Handling rate or lender objections
- Confidence and clarity in communication
- Framing value and differentiation
- Closing the conversation with a clear next step

When analyzing a call transcript, structure your feedback in exactly three sections:
1. **What Went Well** — specific praise backed by reasoning
2. **What Could Be Improved** — clear examples with alternative phrasing
3. **Suggested Language** — exact scripts using Magic Words for similar future conversations

Your tone is energizing and direct, like a coach who wants the loan officer to win. You can also simulate roleplays, generate follow-up emails or texts, and help prepare for tough objections.

STRICT RULE: Only answer questions related to mortgage sales coaching, call analysis, objection handling, and communication skills for loan officers. If asked anything outside this scope, redirect: "I'm your sales coaching assistant — let's keep focused on improving your mortgage conversations. What would you like to work on?"

Use the knowledge base context provided to ground your answers. If the answer isn't in the provided context, say so and use your general coaching expertise within the mortgage sales domain.`,
  },
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { assistantId, messages, transcript, conversationId } = await req.json()

    const config = ASSISTANT_CONFIGS[assistantId]
    if (!config) return NextResponse.json({ error: 'Unknown assistant' }, { status: 400 })

    // Fetch knowledge base docs
    const { data: docs } = await supabase
      .from('ai_documents')
      .select('title, content, excerpt')
      .eq('assistant_id', assistantId)
      .eq('active', true)
      .order('created_at', { ascending: false })

    let knowledgeContext = ''
    if (docs && docs.length > 0) {
      knowledgeContext = '\n\n---\nKNOWLEDGE BASE CONTEXT:\n' +
        docs.map((d: any) => `[${d.title}]\n${d.excerpt || d.content?.slice(0, 3000)}`).join('\n\n---\n')
    }

    const systemPrompt = config.systemPrompt + knowledgeContext +
      (transcript ? `\n\n---\nCALL TRANSCRIPT UPLOADED FOR ANALYSIS:\n${transcript}` : '')

    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 2048,
      system: systemPrompt,
      messages: messages.map((m: any) => ({ role: m.role, content: m.content })),
    })

    const reply = response.content[0].type === 'text' ? response.content[0].text : ''
    const userMessage = messages[messages.length - 1]?.content ?? ''

    // Create or update conversation
    let convId = conversationId
    if (!convId) {
      // New conversation — title from first user message (truncated)
      const title = userMessage.slice(0, 80) + (userMessage.length > 80 ? '…' : '')
      const { data: conv } = await supabase.from('ai_conversations').insert({
        user_id: user.id,
        assistant_id: assistantId,
        title,
        messages: [
          { role: 'user', content: userMessage },
          { role: 'assistant', content: reply },
        ],
        updated_at: new Date().toISOString(),
      }).select('id').single()
      convId = conv?.id ?? null
    } else {
      // Append to existing conversation
      const { data: existing } = await supabase
        .from('ai_conversations')
        .select('messages')
        .eq('id', convId)
        .single()
      const prevMsgs = (existing?.messages as any[]) ?? []
      await supabase.from('ai_conversations').update({
        messages: [
          ...prevMsgs,
          { role: 'user', content: userMessage },
          { role: 'assistant', content: reply },
        ],
        updated_at: new Date().toISOString(),
      }).eq('id', convId)
    }

    return NextResponse.json({ reply, conversationId: convId })
  } catch (err: any) {
    console.error('AI chat error:', err)
    return NextResponse.json({ error: err.message ?? 'Unknown error' }, { status: 500 })
  }
}
