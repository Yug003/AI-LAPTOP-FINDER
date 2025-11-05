'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts'
import SpecTooltip from '@/components/SpecTooltip'

type Laptop = {
  id: number
  name?: string
  brand: string
  model?: string
  price: number
  rating: number
  weight?: number
  performance?: number
  cpuBenchmark?: number
  specs: {
    cpu: string
    ram: string
    storage: string
    gpu: string
    display: string
    battery: string
  }
  purposeTags: string[]
}

type ChartDataEntry = {
  name: string
  price: number
  performance: number
  rating: number
  battery: number
  weight: number
  benchmark: number
  color: string
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1']
const COMPARISON_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444']

const displayName = (l: Laptop) => l.name ?? `${l.brand}${l.model ? ' ' + l.model : ''}`

export default function Compare() {
  const searchParams = useSearchParams()
  const [allLaptops, setAllLaptops] = useState<Laptop[]>([])
  const [selectedLaptops, setSelectedLaptops] = useState<Laptop[]>([])
  const [comparison, setComparison] = useState<any>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [loadingCompare, setLoadingCompare] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [summary, setSummary] = useState<string>('')
  const [viewMode, setViewMode] = useState<'basic' | 'advanced'>('basic')
  const [aiAnalysis, setAiAnalysis] = useState<string>('')

  useEffect(() => {
    // Load all laptops
    fetch('/api/laptops?minPrice=0&maxPrice=100000')
      .then((res) => res.json())
      .then((data) => setAllLaptops(data.items))
      .catch(() => setError('Failed to load laptops'))
  }, [])

  async function performComparison(laptopIds: number[]) {
    const res = await fetch('/api/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ laptopIds }),
    })

    if (!res.ok) throw new Error('Failed to compare laptops')
    
    const data = await res.json()
    setSummary(data.summary)
    setComparison(data.laptops)
    
    // Generate enhanced AI analysis for the compared laptops
    await generateAIAnalysis(data.laptops)
  }

  async function generateAIAnalysis(laptops: Laptop[]) {
    try {
      const analysisPrompt = `Provide a detailed technical analysis comparing these laptops:

${laptops.map((l, idx) => 
  `${idx + 1}. ${displayName(l)} ($${l.price})
   - CPU: ${l.specs.cpu}
   - GPU: ${l.specs.gpu}
   - RAM: ${l.specs.ram}
   - Storage: ${l.specs.storage}
   - Display: ${l.specs.display}″
   - Battery: ${l.specs.battery}
   - Rating: ${l.rating}/5
   - Best for: ${l.purposeTags.join(', ')}`
).join('\n\n')}

Provide:
1. Performance comparison for different use cases (gaming, productivity, content creation)
2. Value for money analysis
3. Pros and cons of each laptop
4. Specific recommendations based on user needs
5. Technical deep-dive on key differences`

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: analysisPrompt }),
      })
      
      const data = await res.json()
      setAiAnalysis(data.reply || 'AI analysis not available')
    } catch (err) {
      console.error('Failed to generate AI analysis:', err)
      setAiAnalysis('Unable to generate detailed AI analysis at this time.')
    }
  }

  async function handleDirectCompare(laptopIds: number[]) {
    setLoadingCompare(true)
    setError('')
    
    try {
      await performComparison(laptopIds)
    } catch (err: any) {
      setError(err.message || 'Failed to compare laptops')
    } finally {
      setLoadingCompare(false)
    }
  }

  // Handle URL query params for direct comparison
  useEffect(() => {
    const idsParam = searchParams.get('ids')
    if (idsParam && allLaptops.length > 0) {
      const ids = idsParam.split(',').map(Number).filter(id => !isNaN(id) && id >= 0)
      if (ids.length >= 2 && ids.length <= 3) {
        const selected = ids.map(id => allLaptops[id]).filter(Boolean)
        if (selected.length === ids.length) {
          setSelectedLaptops(selected)
          // Automatically trigger comparison
          handleDirectCompare(ids)
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, allLaptops])

  function toggleLaptop(laptop: Laptop) {
    setSelectedLaptops((prev) => {
      const exists = prev.some((l) => l.id === laptop.id)
      if (exists) {
        return prev.filter((l) => l.id !== laptop.id)
      } else if (prev.length < 3) {
        return [...prev, laptop]
      }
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
    setError('')

    try {
      // Use stable ids coming from API (aligned with dataset indices)
      const laptopIds = selectedLaptops.map((selected) => selected.id)

      await performComparison(laptopIds)
    } catch (err: any) {
      setError(err.message || 'Failed to compare laptops')
    } finally {
      setLoadingCompare(false)
    }
  }

  const hasUrlIds = searchParams.get('ids') !== null

  // Unified tooltip component for charts
  const TooltipCard = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null
    const d = payload[0].payload || {}
    const rows = [
      ['Name', d.name],
      ['Price', d.price != null ? `$${Number(d.price).toLocaleString()}` : undefined],
      ['Performance', d.performance != null ? String(d.performance) : undefined],
      ['Battery', d.battery != null ? `${d.battery} h` : undefined],
      ['Weight', d.weight != null ? `${d.weight} kg` : undefined],
      ['Rating', d.rating != null ? `★ ${Number(d.rating).toFixed(1)}` : undefined],
      ['Benchmark', d.benchmark != null ? String(d.benchmark) : undefined],
    ].filter(([, v]) => v !== undefined)
    return (
      <div className="rounded-lg bg-white/95 shadow-md border border-black/5 px-3 py-2 max-w-[250px]">
        <div className="font-semibold mb-1 truncate">{d.name || 'Laptop'}</div>
        <div className="space-y-0.5 text-sm text-[var(--muted)]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-2"><span className="min-w-[90px]">{k}:</span><span>{v as string}</span></div>
          ))}
        </div>
      </div>
    )
  }

  // Chart data transformations for comparison analytics
  const comparisonChartData: ChartDataEntry[] = comparison ? comparison.map((l: Laptop, idx: number) => {
    const perf = (typeof l.performance === 'number' && l.performance) ||
      (typeof l.cpuBenchmark === 'number' && Math.max(50, Math.min(100, Math.round((l.cpuBenchmark as number) / 200)))) ||
      Math.round(l.rating * 20)
    
    const batteryStr = l.specs?.battery ?? '0'
    const battery = parseInt(String(batteryStr).split(' ')[0])
    
    return {
      name: displayName(l),
      price: l.price,
      performance: perf,
      rating: l.rating,
      battery: Number.isFinite(battery) ? battery : 8,
      weight: l.weight ?? 2.5,
      benchmark: l.cpuBenchmark ?? Math.round(l.rating * 2000),
      color: COMPARISON_COLORS[idx % COMPARISON_COLORS.length]
    }
  }) : []

  // Radar chart data for comprehensive comparison
  const radarData = comparison ? [
    {
      subject: 'Performance',
      ...comparison.reduce((acc: any, l: Laptop, idx: number) => {
        const perf = (typeof l.performance === 'number' && l.performance) ||
          Math.round(l.rating * 20)
        acc[displayName(l)] = perf
        return acc
      }, {})
    },
    {
      subject: 'Value',
      ...comparison.reduce((acc: any, l: Laptop, idx: number) => {
        // Value score: higher rating, lower relative price = better value
        const maxPrice = Math.max(...comparison.map((x: Laptop) => x.price))
        const valueScore = Math.round((l.rating * 20) * (1 - (l.price / maxPrice) * 0.3))
        acc[displayName(l)] = Math.max(20, valueScore)
        return acc
      }, {})
    },
    {
      subject: 'Battery',
      ...comparison.reduce((acc: any, l: Laptop, idx: number) => {
        const batteryStr = l.specs?.battery ?? '0'
        const battery = parseInt(String(batteryStr).split(' ')[0])
        const batteryScore = Math.min(100, (Number.isFinite(battery) ? battery : 8) * 5)
        acc[displayName(l)] = batteryScore
        return acc
      }, {})
    },
    {
      subject: 'Portability',
      ...comparison.reduce((acc: any, l: Laptop, idx: number) => {
        const weight = l.weight ?? 2.5
        const portabilityScore = Math.max(20, Math.min(100, 100 - (weight - 1) * 25))
        acc[displayName(l)] = Math.round(portabilityScore)
        return acc
      }, {})
    }
  ] : []

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-[var(--foreground)]">Compare Laptops</h1>
          {comparison && comparison.length > 0 && (
            <div className="flex gap-2 bg-white/60 rounded-xl p-1 shadow-soft">
              <button
                onClick={() => setViewMode('basic')}
                className={`px-4 py-2 rounded-xl transition-colors ${
                  viewMode === 'basic'
                    ? 'bg-[#6366f1] text-white shadow-soft'
                    : 'text-[var(--muted)]'
                }`}
              >
                Basic View
              </button>
              <button
                onClick={() => setViewMode('advanced')}
                className={`px-4 py-2 rounded-xl transition-colors ${
                  viewMode === 'advanced'
                    ? 'bg-[#6366f1] text-white shadow-soft'
                    : 'text-[var(--muted)]'
                }`}
              >
                Advanced Analytics
              </button>
            </div>
          )}
        </div>

        {/* Laptop Selection - Hide if loading from URL */}
        {!hasUrlIds && (
        <div className="card-surface shadow-soft rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-[var(--foreground)]">Select Laptops to Compare (2-3)</h2>
          <div className="max-h-96 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {allLaptops.map((laptop) => {
                const isSelected = selectedLaptops.some((l) => l.id === laptop.id)
                return (
                  <button
                    key={laptop.id}
                    onClick={() => toggleLaptop(laptop)}
                    className={`p-3 rounded-xl text-left transition-all shadow-soft ${
                      isSelected
                        ? 'bg-[#6366f1]/15 ring-2 ring-[#6366f1]/40'
                        : 'bg-[#e8e8e8] hover:-translate-y-[1px]'
                    }`}
                  >
                    <div className="font-semibold">{displayName(laptop)}</div>
                    <div className="text-sm text-[var(--muted)]">${laptop.price.toLocaleString()}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {selectedLaptops.length > 0 && (
            <div className="mt-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-[var(--muted)]">
                  Selected: {selectedLaptops.length} laptop{selectedLaptops.length > 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={handleCompare}
                disabled={selectedLaptops.length < 2 || loadingCompare}
                className="px-6 py-2 rounded-xl bg-[#6366f1] text-white font-medium shadow-soft hover:brightness-105 active:translate-y-[1px] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingCompare ? 'Comparing...' : '🤖 Compare with AI'}
              </button>
            </div>
          )}
        </div>
        )}

        {error && <p className="text-red-600 mb-4">{error}</p>}

        {/* Loading indicator when comparing from URL */}
        {hasUrlIds && loadingCompare && !comparison && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#6366f1]"></div>
            <p className="mt-4 text-[var(--muted)]">Loading comparison...</p>
          </div>
        )}

        {/* Basic View - Overview Cards and Basic Analytics */}
        {comparison && comparison.length > 0 && viewMode === 'basic' && (
          <div className="space-y-6">
            {/* Quick View Cards */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-6">Quick Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {comparison.map((laptop: Laptop, idx: number) => (
                  <div key={idx} className="bg-white/60 rounded-xl p-6 transition-transform hover:-translate-y-[2px]" style={{ borderTop: `4px solid ${COMPARISON_COLORS[idx % COMPARISON_COLORS.length]}` }}>
                    <h3 className="text-xl font-bold mb-2 text-[var(--foreground)]">{displayName(laptop)}</h3>
                    <p className="text-3xl font-bold text-[#6366f1] mb-4">${laptop.price.toLocaleString()}</p>
                    <div className="space-y-3">
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">Processor</span>
                        <p className="font-medium"><SpecTooltip term={laptop.specs.cpu}>{laptop.specs.cpu}</SpecTooltip></p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">RAM & Storage</span>
                        <p className="font-medium"><SpecTooltip term={laptop.specs.ram}>{laptop.specs.ram}</SpecTooltip> • <SpecTooltip term={laptop.specs.storage}>{laptop.specs.storage}</SpecTooltip></p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">Graphics</span>
                        <p className="font-medium"><SpecTooltip term={laptop.specs.gpu}>{laptop.specs.gpu}</SpecTooltip></p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">Display</span>
                        <p className="font-medium"><SpecTooltip term={`${laptop.specs.display}″`}>{laptop.specs.display}″</SpecTooltip></p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">Battery</span>
                        <p className="font-medium"><SpecTooltip term={laptop.specs.battery}>{laptop.specs.battery}</SpecTooltip></p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">Rating</span>
                        <p className="font-medium">★ {laptop.rating.toFixed(1)}/5</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)]">Best For</span>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {laptop.purposeTags.map((tag) => (
                            <span key={tag} className="text-xs px-2 py-1 rounded-full bg-[#6366f1]/10 text-[#6366f1] font-medium">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Basic Analytics - Price Comparison */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Price Comparison</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip content={<TooltipCard />} />
                  <Bar dataKey="price" name="Price ($)">
                    {comparisonChartData.map((entry: ChartDataEntry, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            {/* Performance vs Price */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Performance vs Price Analysis</h2>
              <ResponsiveContainer width="100%" height={350}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="performance"
                    name="Performance Score"
                    label={{ value: 'Performance Score', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="price"
                    name="Price"
                    label={{ value: 'Price ($)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<TooltipCard />} />
                  <Legend />
                  <Scatter name="Laptops" data={comparisonChartData} fill="#8884d8">
                    {comparisonChartData.map((entry: ChartDataEntry, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Sweet spot: High performance score with reasonable price
              </p>
            </div>
          </div>
        )}

        {/* Advanced View - Comprehensive Analytics */}
        {comparison && comparison.length > 0 && viewMode === 'advanced' && (
          <div className="space-y-6">
            {/* Comprehensive Radar Comparison */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Comprehensive Performance Radar</h2>
              <ResponsiveContainer width="100%" height={400}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tickCount={5} />
                  {comparison.map((laptop: Laptop, idx: number) => (
                    <Radar
                      key={idx}
                      name={displayName(laptop)}
                      dataKey={displayName(laptop)}
                      stroke={COMPARISON_COLORS[idx % COMPARISON_COLORS.length]}
                      fill={COMPARISON_COLORS[idx % COMPARISON_COLORS.length]}
                      fillOpacity={0.1}
                      strokeWidth={2}
                    />
                  ))}
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Radar chart showing Performance, Value, Battery Life, and Portability scores
              </p>
            </div>

            {/* Advanced Price vs Performance with Size Mapping */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Advanced Performance Analysis</h2>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="performance"
                    name="Performance Score"
                    domain={['dataMin - 5', 'dataMax + 5']}
                    label={{ value: 'Performance Score', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="price"
                    name="Price"
                    label={{ value: 'Price ($)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<TooltipCard />} />
                  <Legend />
                  <Scatter name="Laptops" data={comparisonChartData}>
                    {comparisonChartData.map((entry: ChartDataEntry, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Bubble size represents battery life; position shows performance vs price relationship
              </p>
            </div>

            {/* Battery vs Weight Analysis */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Battery Life vs Portability</h2>
              <ResponsiveContainer width="100%" height={350}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="weight"
                    name="Weight"
                    label={{ value: 'Weight (kg)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="battery"
                    name="Battery Hours"
                    label={{ value: 'Battery (hours)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<TooltipCard />} />
                  <Legend />
                  <Scatter name="Laptops" data={comparisonChartData}>
                    {comparisonChartData.map((entry: ChartDataEntry, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Ideal quadrant: High battery life with low weight (top-left)
              </p>
            </div>

            {/* CPU Benchmark Comparison */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">CPU Benchmark Scores</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={120} />
                  <Tooltip content={<TooltipCard />} />
                  <Bar dataKey="benchmark" name="Benchmark Score">
                    {comparisonChartData.map((entry: ChartDataEntry, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Higher benchmark scores indicate better processing power for demanding tasks
              </p>
            </div>

            {/* Rating Distribution */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Rating Comparison</h2>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={comparisonChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[3.5, 5]} />
                  <Tooltip content={<TooltipCard />} />
                  <Bar dataKey="rating" name="User Rating (★)">
                    {comparisonChartData.map((entry: ChartDataEntry, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                User satisfaction ratings out of 5 stars
              </p>
            </div>
          </div>
        )}

        {/* Enhanced AI Analysis (Advanced View Only) */}
        {aiAnalysis && viewMode === 'advanced' && (
          <div className="card-surface shadow-soft rounded-2xl p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-3 flex items-center">
              🧠 Advanced AI Analysis
            </h2>
            <div className="prose prose-sm max-w-none">
              <div className="whitespace-pre-line text-[var(--muted)] bg-white/30 rounded-xl p-4">
                {aiAnalysis}
              </div>
            </div>
          </div>
        )}

        {/* Detailed Comparison Table */}
        {comparison && comparison.length > 0 && (
          <div className="card-surface shadow-soft rounded-2xl p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-4">Detailed Comparison Table</h2>
            <div className="overflow-x-auto max-h-96 border border-white/20 rounded-xl">
              <table className="w-full text-left relative">
                <thead className="bg-white/60 sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-4 py-3 font-semibold bg-white/60 sticky left-0 z-20 border-r border-white/30">Specification</th>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <th key={idx} className="px-4 py-3 font-semibold min-w-[200px]" style={{ color: COMPARISON_COLORS[idx % COMPARISON_COLORS.length] }}>
                        {displayName(laptop)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/30">
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Brand</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">{laptop.brand}</td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Model</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">{laptop.model}</td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Price</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3 text-[#6366f1] font-semibold">
                        ${laptop.price.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Rating</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        ★ {laptop.rating.toFixed(1)}/5
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">CPU</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.cpu}>{laptop.specs.cpu}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">GPU</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.gpu}>{laptop.specs.gpu}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">RAM</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.ram}>{laptop.specs.ram}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Storage</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.storage}>{laptop.specs.storage}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Battery</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.battery}>{laptop.specs.battery}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Display</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={`${laptop.specs.display}″`}>{laptop.specs.display}″</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-white/10 transition-colors">
                    <td className="px-4 py-3 font-medium bg-white/40 sticky left-0 border-r border-white/30">Best For</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {laptop.purposeTags.map((tag) => (
                            <span key={tag} className="text-xs px-2 py-1 rounded-full bg-white/50">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AI Summary */}
        {summary && (
          <div className="card-surface shadow-soft rounded-2xl p-6">
            <h2 className="text-2xl font-semibold mb-3 flex items-center">
              🤖 AI Comparison Summary
            </h2>
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-line text-[var(--muted)]">{summary}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
