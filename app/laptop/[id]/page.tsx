"use client"

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'

// Simple types matching API shape
type Laptop = {
  id: number
  name: string
  brand: string
  price: number
  specs: Record<string, any>
  description: string
  images: string[]
  rating: number
}

export default function LaptopDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [laptop, setLaptop] = useState<Laptop | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const id = useMemo(() => Number(params?.id), [params])

  useEffect(() => {
    if (!id || Number.isNaN(id)) return
    let mounted = true
    ;(async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/laptops?id=${id}`, { cache: 'no-store' })
        if (!res.ok) throw new Error(`Failed to load laptop (${res.status})`)
        const data = await res.json()
        if (!mounted) return
        setLaptop(data)
        // SEO (client fallback for dynamic title/description)
        if (typeof document !== 'undefined') {
          document.title = `${data.name} • Laptop Finder`
          const meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null
          if (meta) meta.content = data.description || `${data.name} specs, price and details.`
          else {
            const m = document.createElement('meta')
            m.name = 'description'
            m.content = data.description || `${data.name} specs, price and details.`
            document.head.appendChild(m)
          }
        }
      } catch (e: any) {
        setError(e.message || 'Failed to load laptop')
      } finally {
        setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [id])

  const images = useMemo(() => {
    const imgs = laptop?.images && laptop.images.length ? laptop.images : ['/images/placeholder.svg']
    // Deduplicate and ensure valid strings
    return Array.from(new Set(imgs.filter(Boolean)))
  }, [laptop])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#6366f1]"></div>
          <p className="mt-4 text-[var(--muted)]">Loading laptop...</p>
        </div>
      </div>
    )
  }

  if (error || !laptop) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="max-w-3xl mx-auto card-surface shadow-md rounded-2xl p-8 text-center">
          <p className="text-red-600 mb-4">{error || 'Laptop not found'}</p>
          <Link href="/" className="px-4 py-2 rounded-xl bg-[#6366f1] text-white inline-block">Go back</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Gallery */}
        <div className="card-surface shadow-md rounded-2xl p-4">
          <div className="rounded-xl overflow-hidden">
            <Swiper slidesPerView={1} className="rounded-xl">
              {images.map((src, i) => (
                <SwiperSlide key={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${laptop.name} image ${i + 1}`}
                    className="w-full h-[380px] object-contain bg-[#e8e8e8] transition-transform duration-200 hover:scale-[1.02]"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/placeholder.svg' }}
                  />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
          {/* Thumbnails */}
          <div className="mt-3 grid grid-cols-5 gap-2">
            {images.map((src, i) => (
              <button key={i} onClick={() => {
                const el = document.querySelector('.swiper') as any
                el?.swiper?.slideTo?.(i)
              }} className="aspect-square rounded-lg overflow-hidden bg-[#e8e8e8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${laptop.name} thumbnail ${i + 1}`} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/placeholder.svg' }} />
              </button>
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="card-surface shadow-md rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-[var(--foreground)]">{laptop.name}</h1>
              <p className="mt-1 text-[#6366f1] text-xl font-semibold">${laptop.price.toLocaleString()}</p>
            </div>
            <div className="text-sm text-yellow-600 whitespace-nowrap">★ {laptop.rating.toFixed(1)}</div>
          </div>

          <p className="mt-4 text-[var(--muted)]">{laptop.description || 'No description available.'}</p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(laptop.specs || {}).map(([k, v]) => (
              <div key={k} className="bg-white/50 rounded-xl p-4">
                <div className="text-xs font-semibold text-[var(--muted)]">{k.toUpperCase()}</div>
                <div className="text-[var(--foreground)] font-medium mt-1">{String(v)}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => router.push(`/compare?ids=${id}`)}
              className="px-6 py-3 rounded-xl bg-[#6366f1] text-white font-medium shadow-md hover:brightness-105 active:translate-y-[1px] transition-all"
            >
              Compare
            </button>
            <Link href="/" className="px-6 py-3 rounded-xl bg-[#e8e8e8] text-[var(--foreground)] font-medium shadow-md hover:brightness-105">
              Back to results
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
