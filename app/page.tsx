"use client"

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Element, Link as ScrollLink, scroller } from 'react-scroll'
import { motion } from 'framer-motion'
import { Home as HomeIcon, Scale as CompareIcon, MessageSquare, Mail, Menu, X } from 'lucide-react'
import SpecTooltip from '@/components/SpecTooltip'

// Types
type Laptop = {
  id: number
  name?: string
  brand: string
  model?: string
  price: number
  rating: number
  images?: string[]
  specs: {
    cpu: string
    ram: string
    storage: string
    gpu: string
    display: string
    battery?: string
  }
  purposeTags?: string[]
}

type AIRecommendation = {
  laptop: Laptop
  rank: number
  explanation: string
}

const displayName = (l: Laptop) => l.name ?? `${l.brand}${l.model ? ' ' + l.model : ''}`

type ChatMessage = { role: 'user' | 'assistant'; content: string }

// Motion helpers
const fadeUp = { initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 0.5 } }

export default function DashboardSinglePage() {
  // Sidebar
  const [open, setOpen] = useState(false)

  // Home (search)
  const [minPrice, setMinPrice] = useState<string>("")
  const [maxPrice, setMaxPrice] = useState<string>("")
  const [purpose, setPurpose] = useState<string>("")
  const [loading, setLoading] = useState<boolean>(false)
  const [results, setResults] = useState<Laptop[]>([])
  const [aiResults, setAiResults] = useState<AIRecommendation[]>([])
  const [isAIView, setIsAIView] = useState<boolean>(false)
  const [error, setError] = useState<string>("")

  const searchDisabled = useMemo(() => !minPrice || !maxPrice, [minPrice, maxPrice])

  // Compare state (embedded)
  const [allLaptops, setAllLaptops] = useState<Laptop[]>([])
  const [selectedLaptops, setSelectedLaptops] = useState<Laptop[]>([])
  const [comparison, setComparison] = useState<any>(null)
  const [summary, setSummary] = useState<string>('')
  const [loadingCompare, setLoadingCompare] = useState<boolean>(false)

  // Chat state (embedded)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hello! I'm your AI assistant for Laptop Finder AI Pro. I can help you find the perfect laptop based on your needs. Try asking: 'Best laptop for gaming under $1500' or 'Compare MacBook vs Dell XPS'. What are you looking for?",
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  // Initial load
  useEffect(() => {
    ;(async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/laptops?minPrice=0&maxPrice=100000')
        const data = await res.json()
        setResults((data.items as Laptop[]).slice(0, 15))
        setAllLaptops(data.items as Laptop[])
      } catch {}
      setLoading(false)
    })()
  }, [])

  // Search actions
  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    setIsAIView(false)
    try {
      const params = new URLSearchParams()
      if (minPrice) params.set('minPrice', String(Number(minPrice)))
      if (maxPrice) params.set('maxPrice', String(Number(maxPrice)))
      if (purpose) params.set('purpose', purpose)
      const res = await fetch(`/api/laptops?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to fetch laptops')
      const data = await res.json()
      setResults((data.items as Laptop[]).slice(0, 15))
      scroller.scrollTo('compare', { smooth: true, duration: 500, offset: -40 })
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleAIRecommend(e: React.FormEvent) {
    e.preventDefault()
    if (searchDisabled) return
    setLoading(true)
    setError("")
    setIsAIView(true)
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          minPrice: Number(minPrice),
          maxPrice: Number(maxPrice),
          purpose: purpose || undefined,
        }),
      })
      if (!res.ok) throw new Error('Failed to get AI recommendations')
      const data = await res.json()
      setAiResults(data.items || [])
      scroller.scrollTo('compare', { smooth: true, duration: 500, offset: -40 })
    } catch (err: any) {
      setError(err.message ?? 'Failed to get AI recommendations')
    } finally {
      setLoading(false)
    }
  }

  // Compare helpers
  function toggleLaptop(laptop: Laptop) {
    setSelectedLaptops((prev) => {
      const exists = prev.some((l) => l.id === laptop.id)
      if (exists) return prev.filter((l) => l.id !== laptop.id)
      if (prev.length < 3) return [...prev, laptop]
      return prev
    })
    setComparison(null)
    setSummary('')
  }

  async function handleCompare() {
    if (selectedLaptops.length < 2) {
      setError('Please select at least 2 laptops to compare')
      return
    }
    setLoadingCompare(true)
    try {
      const ids = selectedLaptops.map((sel) => sel.id)
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ laptopIds: ids }),
      })
      if (!res.ok) throw new Error('Failed to compare laptops')
      const data = await res.json()
      setComparison(data.laptops)
      setSummary(data.summary)
    } catch (e: any) {
      setError(e.message || 'Failed to compare laptops')
    } finally {
      setLoadingCompare(false)
    }
  }

  // Chat send
  async function sendChat() {
    if (!input.trim()) return
    setSending(true)
    const userMessage = input.trim()
    const next: ChatMessage[] = [...messages, { role: 'user', content: userMessage }]
    setMessages(next)
    setInput('')
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage,
          conversationHistory: next.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          }))
        }),
      })
      
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      }
      
      const data = await res.json()
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply || data.response || 'No response received' }])
    } catch (error) {
      console.error('Chat error:', error)
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Sorry, I had trouble responding. Please try again.' }])
    } finally {
      setSending(false)
    }
  }

  // UI
  return (
    <div className="min-h-screen flex bg-[var(--background)]">
      {/* Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:sticky md:top-0 md:h-screen border-r border-white/30 p-4 gap-4 bg-[#f9f9f9]">
        <div className="text-xl font-bold px-2 pt-2">Laptop Finder</div>
        <nav className="mt-2 flex flex-col gap-2">
          <ScrollLink to="home" smooth duration={500} offset={-40} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-black/5 cursor-pointer">
            <HomeIcon size={18} /> <span>Home</span>
          </ScrollLink>
          <ScrollLink to="compare" smooth duration={500} offset={-40} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-black/5 cursor-pointer">
            <CompareIcon size={18} /> <span>Compare</span>
          </ScrollLink>
          <ScrollLink to="chat" smooth duration={500} offset={-40} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-black/5 cursor-pointer">
            <MessageSquare size={18} /> <span>AI Chat</span>
          </ScrollLink>
          <ScrollLink to="contact" smooth duration={500} offset={-40} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-black/5 cursor-pointer">
            <Mail size={18} /> <span>Contact</span>
          </ScrollLink>
        </nav>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-3 left-3 z-40">
        <button onClick={() => setOpen((v) => !v)} className="p-2 rounded-lg bg-[#e8e8e8] shadow-md">
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
        {open && (
          <div className="mt-2 rounded-xl bg-white/90 backdrop-blur shadow-lg p-2 border border-black/5">
            <div className="flex flex-col">
              {[
                { k: 'home', label: 'Home', icon: <HomeIcon size={16} /> },
                { k: 'compare', label: 'Compare', icon: <CompareIcon size={16} /> },
                { k: 'chat', label: 'AI Chat', icon: <MessageSquare size={16} /> },
                { k: 'contact', label: 'Contact', icon: <Mail size={16} /> },
              ].map((i) => (
                <ScrollLink key={i.k} to={i.k} smooth duration={500} offset={-40} onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-black/5 cursor-pointer">
                  {i.icon} <span>{i.label}</span>
                </ScrollLink>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main content */}
      <main className="flex-1 md:ml-0 px-4 md:px-8 lg:px-12 w-full">
        {/* Home / Hero */}
        <Element name="home">
          <motion.section {...fadeUp} className="max-w-6xl mx-auto pt-12 md:pt-16">
            <div className="rounded-3xl p-8 md:p-12 bg-[#e8e8e8] shadow-soft">
              <h1 className="text-4xl md:text-5xl font-bold">Find Your Perfect Laptop</h1>
              <p className="mt-3 text-lg text-[var(--muted)]">Search and compare specs with AI assistance.</p>
              <form onSubmit={handleSearch} className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-3">
                <input aria-label="Min Price" type="number" min={0} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Min price" className="px-4 py-3 rounded-xl bg-white text-[var(--foreground)] shadow-soft" />
                <input aria-label="Max Price" type="number" min={0} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max price" className="px-4 py-3 rounded-xl bg-white text-[var(--foreground)] shadow-soft" />
                <select aria-label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} className="px-4 py-3 rounded-xl bg-white text-[var(--foreground)] shadow-soft">
                  <option value="">Any</option>
                  <option value="student">Student</option>
                  <option value="office">Office</option>
                  <option value="travel">Travel</option>
                  <option value="gaming">Gaming</option>
                  <option value="creator">Creator</option>
                  <option value="developer">Developer</option>
                </select>
                <div className="flex gap-2">
                  <button type="submit" disabled={searchDisabled || loading} className="flex-1 px-4 py-3 rounded-xl bg-[#6366f1] text-white shadow-soft disabled:opacity-50">{loading && !isAIView ? 'Searching…' : 'Search'}</button>
                  <button type="button" onClick={handleAIRecommend} disabled={searchDisabled || loading} className="flex-1 px-4 py-3 rounded-xl bg-[#6366f1]/90 text-white shadow-soft disabled:opacity-50">{loading && isAIView ? 'Thinking…' : 'AI Recommend'}</button>
                </div>
              </form>
              {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            </div>

            {/* Featured results grid */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((laptop, idx) => {
                const cardId = typeof laptop.id === 'number' ? laptop.id : idx
                const firstImg = (laptop.images && laptop.images[0]) || '/images/placeholder.svg'
                return (
                  <motion.div key={`${laptop.brand}-${laptop.model ?? laptop.name}-${cardId}`} {...fadeUp}>
                    <Link href={`/laptop/${cardId}`} className="block card-surface shadow-soft rounded-2xl p-5 hover:-translate-y-[2px] transition-transform">
                      <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#e8e8e8]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={firstImg} alt={`${laptop.brand} ${laptop.model ?? laptop.name} thumbnail`} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/placeholder.svg' }} />
                      </div>
                      <div className="flex items-baseline justify-between mt-3">
                        <h3 className="text-lg font-semibold">{laptop.brand} {laptop.model ?? ''}</h3>
                        <span className="text-sm text-yellow-600">★ {laptop.rating.toFixed(1)}</span>
                      </div>
                      <p className="mt-1 text-[#6366f1] font-semibold">${laptop.price.toLocaleString()}</p>
                      <ul className="mt-3 text-sm text-[var(--muted)] space-y-1">
                        <li><span className="font-medium">CPU:</span> <SpecTooltip term={laptop.specs.cpu}>{laptop.specs.cpu}</SpecTooltip></li>
                        <li><span className="font-medium">RAM:</span> <SpecTooltip term={laptop.specs.ram}>{laptop.specs.ram}</SpecTooltip></li>
                        <li><span className="font-medium">Storage:</span> <SpecTooltip term={laptop.specs.storage}>{laptop.specs.storage}</SpecTooltip></li>
                        <li><span className="font-medium">GPU:</span> <SpecTooltip term={laptop.specs.gpu}>{laptop.specs.gpu}</SpecTooltip></li>
                        <li><span className="font-medium">Display:</span> <SpecTooltip term={`${laptop.specs.display}″`}>{laptop.specs.display}″</SpecTooltip></li>
                      </ul>
                    </Link>
                  </motion.div>
                )
              })}
            </div>
          </motion.section>
        </Element>

        {/* Compare */}
        <Element name="compare">
          <motion.section {...fadeUp} className="max-w-6xl mx-auto pt-16">
            <h2 className="text-3xl font-bold mb-4">Compare</h2>
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <p className="text-[var(--muted)] mb-3">Select up to 3 laptops to compare.</p>
              <div className="max-h-80 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {allLaptops.map((laptop) => {
                    const isSelected = selectedLaptops.some((l) => l.id === laptop.id)
                    return (
                      <button key={laptop.id} onClick={() => toggleLaptop(laptop)} className={`p-3 rounded-xl text-left transition-all shadow-soft ${isSelected ? 'bg-[#6366f1]/15 ring-2 ring-[#6366f1]/40' : 'bg-[#e8e8e8] hover:-translate-y-[1px]'}`}>
                        <div className="font-semibold">{displayName(laptop)}</div>
                        <div className="text-sm text-[var(--muted)]">${laptop.price.toLocaleString()}</div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-sm text-[var(--muted)]">Selected: {selectedLaptops.length} / 3</p>
                <button onClick={handleCompare} disabled={selectedLaptops.length < 2 || loadingCompare} className="px-6 py-2 rounded-xl bg-[#6366f1] text-white font-medium shadow-soft disabled:opacity-50">
                  {loadingCompare ? 'Comparing…' : 'Compare with AI'}
                </button>
              </div>
            </div>

            {comparison && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {comparison.map((l: Laptop, idx: number) => (
                  <div key={idx} className="bg-white/70 rounded-xl p-6 shadow-soft">
                    <h3 className="text-xl font-semibold mb-2">{displayName(l)}</h3>
                    <p className="text-2xl font-bold text-[#6366f1] mb-3">${l.price.toLocaleString()}</p>
                    <ul className="text-sm space-y-1 text-[var(--muted)]">
                      <li><span className="font-medium">CPU:</span> {l.specs.cpu}</li>
                      <li><span className="font-medium">GPU:</span> {l.specs.gpu}</li>
                      <li><span className="font-medium">RAM:</span> {l.specs.ram}</li>
                      <li><span className="font-medium">Storage:</span> {l.specs.storage}</li>
                      {l.specs.display && (<li><span className="font-medium">Display:</span> {l.specs.display}″</li>)}
                      {l.specs.battery && (<li><span className="font-medium">Battery:</span> {l.specs.battery}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {summary && (
              <div className="mt-6 card-surface shadow-soft rounded-2xl p-6">
                <h3 className="text-2xl font-semibold mb-2">AI Summary</h3>
                <p className="whitespace-pre-line text-[var(--muted)]">{summary}</p>
              </div>
            )}
          </motion.section>
        </Element>

        {/* Chat */}
        <Element name="chat">
          <motion.section {...fadeUp} className="max-w-4xl mx-auto pt-16">
            <h2 className="text-3xl font-bold mb-4">AI Chat</h2>
            <div className="card-surface shadow-soft rounded-2xl p-4">
              <div className="h-80 overflow-y-auto p-2 rounded-lg bg-white/60">
                {messages.length === 0 && (
                  <p className="text-[var(--muted)] text-sm">Ask about laptops, specs, or recommendations…</p>
                )}
                <div className="space-y-3">
                  {messages.map((m, i) => (
                    <div key={i} className={`max-w-[80%] rounded-xl px-3 py-2 ${m.role === 'user' ? 'ml-auto bg-[#6366f1] text-white' : 'bg-[#e8e8e8] text-[var(--foreground)]'}`}>
                      <div className="whitespace-pre-wrap">{m.content}</div>
                    </div>
                  ))}
                  {sending && (
                    <div className="bg-[#e8e8e8] rounded-xl px-3 py-2 max-w-[80%]">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <input 
                  value={input} 
                  onChange={(e) => setInput(e.target.value)} 
                  onKeyDown={(e) => { if (e.key === 'Enter' && !sending && input.trim()) { e.preventDefault(); sendChat() } }} 
                  placeholder="Type your message…" 
                  className="flex-1 px-3 py-2 rounded-xl bg-white shadow-soft text-[var(--foreground)] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#6366f1]/50 disabled:opacity-50" 
                  disabled={sending}
                />
                <button 
                  onClick={sendChat} 
                  disabled={sending || !input.trim()} 
                  className="px-4 py-2 rounded-xl bg-[#6366f1] text-white shadow-soft disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-105 transition-all"
                >
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </motion.section>
        </Element>

        {/* Contact */}
        <Element name="contact">
          <motion.section {...fadeUp} className="max-w-4xl mx-auto pt-16 pb-20">
            <h2 className="text-3xl font-bold mb-3">Contact</h2>
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <p className="text-[var(--muted)]">Questions or feedback? Email us at <a href="mailto:support@laptopfinder.app" className="text-[#6366f1] underline">support@laptopfinder.app</a>.</p>
            </div>
          </motion.section>
        </Element>
      </main>
    </div>
  )
}

