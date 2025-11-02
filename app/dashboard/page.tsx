'use client'

import { useEffect, useState } from 'react'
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
} from 'recharts'

type Laptop = {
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

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1']

const displayName = (l: Laptop) => l.name ?? `${l.brand}${l.model ? ' ' + l.model : ''}`

export default function Dashboard() {
  // Unified tooltip for charts (only on hover)
  const TooltipCard = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null
    const d = payload[0].payload || {}
    const rows = [
      ['Price', d.price != null ? `$${Number(d.price).toLocaleString()}` : undefined],
      ['Performance', d.performance != null ? String(d.performance) : undefined],
      ['Battery', d.battery != null ? `${d.battery} h` : undefined],
      ['Weight', d.weight != null ? `${d.weight} kg` : undefined],
      ['Rating', d.rating != null ? `★ ${Number(d.rating).toFixed(1)}` : undefined],
      ['Benchmark', d.benchmark != null ? String(d.benchmark) : undefined],
    ].filter(([, v]) => v !== undefined)
    return (
      <div className="rounded-lg bg-white/95 shadow-md border border-black/5 px-3 py-2">
        <div className="font-semibold mb-1 max-w-[220px] truncate">{d.name || 'Laptop'}</div>
        <div className="space-y-0.5 text-sm text-[var(--muted)]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-2"><span className="min-w-[90px]">{k}:</span><span>{v as string}</span></div>
          ))}
        </div>
      </div>
    )
  }
  const [laptops, setLaptops] = useState<Laptop[]>([])
  const [viewMode, setViewMode] = useState<'basic' | 'advanced'>('basic')
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    fetch('/api/laptops?minPrice=0&maxPrice=100000')
      .then((res) => res.json())
      .then((data) => {
        setLaptops(data.items)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  // Chart data transformations
  const priceVsPerformance = laptops
    .map((l) => {
      const perf = (typeof l.performance === 'number' && l.performance) ||
        (typeof l.cpuBenchmark === 'number' && Math.max(50, Math.min(100, Math.round((l.cpuBenchmark as number) / 200)))) ||
        Math.round(l.rating * 20)
      return {
        name: displayName(l),
        price: l.price,
        performance: perf,
      }
    })

  const batteryVsWeight = laptops
    .map((l) => {
      const batteryStr = (l as any)?.specs?.battery ?? '0'
      const battery = parseInt(String(batteryStr).split(' ')[0])
      const weight = typeof l.weight === 'number' ? l.weight : undefined
      return {
        name: displayName(l),
        battery: Number.isFinite(battery) ? battery : 0,
        weight: weight ?? 3.0,
      }
    })

  const ratingVsPrice = laptops.map((l) => ({
    name: displayName(l),
    rating: l.rating,
    price: l.price,
  }))

  const performanceByCategory = Object.entries(
    laptops.reduce((acc, l) => {
      const tags = (l as any)?.purposeTags
      const category = Array.isArray(tags) && tags.length ? String(tags[0]) : 'other'
      if (!acc[category]) acc[category] = { total: 0, count: 0 }
      if (typeof l.performance === 'number') {
        acc[category].total += l.performance
        acc[category].count += 1
      }
      return acc
    }, {} as Record<string, { total: number; count: number }>)
  ).map(([category, { total, count }]) => ({
    category: category.charAt(0).toUpperCase() + category.slice(1),
    performance: count ? Math.round(total / count) : 0,
  }))

  const cpuBenchmarks = laptops
    .map((l) => ({
      name: displayName(l),
      benchmark: (l.cpuBenchmark ?? Math.round(l.rating * 2000)),
    }))
    .sort((a, b) => b.benchmark - a.benchmark)
    .slice(0, 10)

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Dashboard</h1>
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
              Advanced View
            </button>
          </div>
        </div>

        {viewMode === 'basic' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Overall Ratings */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Top Rated Laptops</h2>
              <div className="space-y-3">
                {laptops
                  .sort((a, b) => b.rating - a.rating)
                  .slice(0, 5)
                  .map((laptop, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{displayName(laptop)}</div>
                        <div className="text-sm text-[var(--muted)]">${laptop.price.toLocaleString()}</div>
                      </div>
                      <div className="text-yellow-500 font-bold">
                        ★ {laptop.rating.toFixed(1)}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Price Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={ratingVsPrice}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" hide />
                  <YAxis />
                  <Tooltip content={<TooltipCard />} />
                  <Bar dataKey="price" fill="#8884d8">
                    {ratingVsPrice.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Battery Life Leaderboard */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Best Battery Life</h2>
              <div className="space-y-3">
                {laptops
                  .sort((a, b) => {
                    const aHours = parseInt(a.specs.battery.split(' ')[0])
                    const bHours = parseInt(b.specs.battery.split(' ')[0])
                    return bHours - aHours
                  })
                  .slice(0, 5)
                  .map((laptop, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{displayName(laptop)}</div>
                        <div className="text-sm text-[var(--muted)]">{laptop.specs.display}″ display</div>
                      </div>
                      <div className="text-blue-600 font-bold">{laptop.specs.battery}</div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Average Stats */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Average Statistics</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[var(--muted)]">Average Price</span>
                  <span className="font-bold text-lg">
                    ${Math.round(laptops.reduce((sum, l) => sum + l.price, 0) / laptops.length).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--muted)]">Average Rating</span>
                  <span className="font-bold text-lg">
                    ★ {(laptops.reduce((sum, l) => sum + l.rating, 0) / laptops.length).toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--muted)]">Total Laptops</span>
                  <span className="font-bold text-lg">{laptops.length}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Price vs Performance Scatter */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Price vs Performance Analysis</h2>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="performance"
                    name="Performance Score"
                    label={{ value: 'Performance', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="price"
                    name="Price"
                    label={{ value: 'Price ($)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<TooltipCard />} />
                  <Legend />
                  <Scatter name="Laptops" data={priceVsPerformance} fill="#8884d8" />
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Higher performance score typically correlates with higher price
              </p>
            </div>

            {/* Battery vs Weight Scatter */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Battery Life vs Weight Analysis</h2>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="weight"
                    name="Weight"
                    label={{ value: 'Weight (lbs)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="battery"
                    name="Battery Hours"
                    label={{ value: 'Battery (hours)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<TooltipCard />} />
                  <Legend />
                  <Scatter name="Laptops" data={batteryVsWeight} fill="#82ca9d" />
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Lighter laptops often sacrifice battery life for portability
              </p>
            </div>

            {/* Rating vs Price */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Rating vs Price Relationship</h2>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="rating"
                    name="Rating"
                    domain={[3.5, 5]}
                    label={{ value: 'Rating (★)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="price"
                    name="Price"
                    label={{ value: 'Price ($)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<TooltipCard />} />
                  <Legend />
                  <Scatter name="Laptops" data={ratingVsPrice} fill="#ffc658" />
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Higher ratings don’t always mean higher prices
              </p>
            </div>

            {/* Top 10 CPU Benchmarks */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Top 10 CPU Benchmark Scores</h2>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={cpuBenchmarks} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={150} />
                  <Tooltip content={<TooltipCard />} />
                  <Legend />
                  <Bar dataKey="benchmark" fill="#ff7c7c" name="Benchmark Score" />
                </BarChart>
              </ResponsiveContainer>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Higher benchmark scores indicate better processing power
              </p>
            </div>

            {/* Performance by Category */}
            <div className="card-surface shadow-soft rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-4">Average Performance by Category</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={performanceByCategory}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="performance" fill="#8dd1e1" name="Avg Performance Score" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
