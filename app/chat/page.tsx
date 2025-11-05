'use client'

import { useState, useRef, useEffect } from 'react'

type Message = {
  role: 'user' | 'assistant'
  content: string
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello! I'm your AI assistant for Laptop Finder AI Pro. I can help you find the perfect laptop based on your needs. Try asking: 'Best laptop for gaming under $1500' or 'Compare MacBook vs Dell XPS'. What are you looking for?",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [aiStatus, setAiStatus] = useState<'online' | 'fallback' | 'offline'>('online')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')
    setLoading(true)

    // Add user message
    const newMessages = [...messages, { role: 'user' as const, content: userMessage }]
    setMessages(newMessages)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          conversationHistory: newMessages.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      if (!res.ok) throw new Error('Failed to get response')

      const data = await res.json()
      
      // Update AI status based on response
      if (data.model === 'fallback') {
        setAiStatus('fallback')
      } else if (data.model && data.model !== 'error') {
        setAiStatus('online')
      }
      
      setMessages([...newMessages, { role: 'assistant' as const, content: data.response || data.reply || 'No response received' }])
    } catch (error) {
      console.error('Chat error:', error)
      setMessages([
        ...newMessages,
        {
          role: 'assistant' as const,
          content: "Sorry, I encountered an error. Please try again or rephrase your question.",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[var(--foreground)]">AI Chat Assistant</h1>
          <div className="mt-2 flex items-center justify-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${
              aiStatus === 'online' ? 'bg-green-500' : 
              aiStatus === 'fallback' ? 'bg-yellow-500' : 'bg-red-500'
            }`}></div>
            <span className="text-[var(--muted)]">
              {aiStatus === 'online' ? 'AI Online' : 
               aiStatus === 'fallback' ? 'Using Fallback Responses' : 'AI Offline'}
            </span>
          </div>
        </div>

        <div className="card-surface shadow-soft rounded-2xl p-6 h-[600px] flex flex-col">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto mb-4 space-y-4 pr-2">
            {messages.map((message, idx) => (
              <div
                key={idx}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-4 shadow-soft ${
                    message.role === 'user'
                      ? 'bg-[#6366f1] text-white'
                      : 'bg-white/60 text-[var(--foreground)]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{message.content}</div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white/60 rounded-2xl p-4 shadow-soft">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="border-t border-white/50 pt-4">
            <div className="flex space-x-4">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about laptops, compare models, get recommendations..."
                className="flex-1 px-4 py-2 rounded-xl bg-[#e8e8e8] text-[var(--foreground)] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#6366f1]/50 shadow-soft"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-6 py-2 bg-[#6366f1] text-white rounded-xl shadow-soft hover:brightness-105 active:translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#6366f1]/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Sending...' : 'Send'}
              </button>
            </div>

            {/* Quick Suggestions */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setInput('Best laptop for gaming under $1500')}
                disabled={loading}
                className="text-xs px-3 py-1 rounded-full bg-white/60 text-[var(--foreground)] hover:bg-white/80 transition-colors disabled:opacity-50"
              >
                Gaming under $1500
              </button>
              <button
                type="button"
                onClick={() => setInput('Compare MacBook vs Dell XPS')}
                disabled={loading}
                className="text-xs px-3 py-1 rounded-full bg-white/60 text-[var(--foreground)] hover:bg-white/80 transition-colors disabled:opacity-50"
              >
                MacBook vs XPS
              </button>
              <button
                type="button"
                onClick={() => setInput('Best laptop for students')}
                disabled={loading}
                className="text-xs px-3 py-1 rounded-full bg-white/60 text-[var(--foreground)] hover:bg-white/80 transition-colors disabled:opacity-50"
              >
                Student laptop
              </button>
              <button
                type="button"
                onClick={() => setInput('Longest battery life laptop')}
                disabled={loading}
                className="text-xs px-3 py-1 rounded-full bg-white/60 text-[var(--foreground)] hover:bg-white/80 transition-colors disabled:opacity-50"
              >
                Best battery
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
