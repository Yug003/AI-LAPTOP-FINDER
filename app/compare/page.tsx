'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import SpecTooltip from '@/components/SpecTooltip'

type Laptop = {
  id: number
  name?: string
  brand: string
  model?: string
  price: number
  rating: number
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-center text-[var(--foreground)]">Compare Laptops</h1>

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

        {/* Comparison Cards - Visual side-by-side cards */}
        {comparison && comparison.length > 0 && (
          <div className="card-surface shadow-soft rounded-2xl p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-6">Quick View</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {comparison.map((laptop: Laptop, idx: number) => (
                <div key={idx} className="bg-white/60 rounded-xl p-6 transition-transform hover:-translate-y-[2px]">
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
        )}

        {/* Detailed Comparison Table */}
        {comparison && comparison.length > 0 && (
          <div className="card-surface shadow-soft rounded-2xl p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-4">Detailed Comparison</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white/40">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Specification</th>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <th key={idx} className="px-4 py-3 font-semibold">
                        {displayName(laptop)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/40">
                  <tr>
                    <td className="px-4 py-3 font-medium">Brand</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">{laptop.brand}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Model</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">{laptop.model}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Price</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3 text-[#6366f1] font-semibold">
                        ${laptop.price.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Rating</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        ★ {laptop.rating.toFixed(1)}/5
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">CPU</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.cpu}>{laptop.specs.cpu}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">GPU</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.gpu}>{laptop.specs.gpu}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">RAM</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.ram}>{laptop.specs.ram}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Storage</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.storage}>{laptop.specs.storage}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Battery</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={laptop.specs.battery}>{laptop.specs.battery}</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Display</td>
                    {comparison.map((laptop: Laptop, idx: number) => (
                      <td key={idx} className="px-4 py-3">
                        <SpecTooltip term={`${laptop.specs.display}″`}>{laptop.specs.display}″</SpecTooltip>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Best For</td>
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
