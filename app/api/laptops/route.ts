import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import laptops from '@/data/laptops.json'

type DataLaptop = {
  brand: string
  model: string
  price: number
  rating: number
  specs: {
    cpu: string
    ram: string
    storage: string
    gpu: string
    display: string
    battery?: string
  }
  purposeTags: string[]
}

type ApiLaptop = {
  id: number
  name: string
  brand: string
  price: number
  specs: Record<string, any>
  description: string
  images: string[]
  rating: number
  createdAt: string
}

function toApiLaptopFromJson(l: DataLaptop, idx: number): ApiLaptop {
  const name = `${l.brand} ${l.model}`
  const description = `${name} • ${l.specs.cpu}, ${l.specs.ram}, ${l.specs.storage}, ${l.specs.gpu}. Great for ${l.purposeTags.join(', ')}.`
  const base = `/images/sample-laptops/${encodeURIComponent(l.brand.toLowerCase())}-${encodeURIComponent(l.model.toLowerCase().replace(/\s+/g, '-'))}`
  const images = [
    `${base}-1.jpg`,
    `${base}-2.jpg`,
    `${base}-3.jpg`,
  ]
  return {
    id: idx,
    name,
    brand: l.brand,
    price: Math.round(l.price),
    specs: l.specs as any,
    description,
    images,
    rating: l.rating,
    createdAt: new Date().toISOString(),
  }
}

async function getFromPrismaByIds(ids: number[]): Promise<ApiLaptop[]> {
  try {
    const items = await (prisma as any).laptop.findMany({
      where: { id: { in: ids } },
      orderBy: { id: 'asc' },
    })
    return (items || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      brand: r.brand,
      price: r.price,
      specs: r.specs,
      description: r.description,
      images: r.images ?? [],
      rating: r.rating ?? 0,
      createdAt: r.createdAt?.toISOString?.() ?? new Date().toISOString(),
    }))
  } catch {
    return []
  }
}

async function getFromPrismaAll(): Promise<ApiLaptop[]> {
  try {
    const items = await (prisma as any).laptop.findMany({ orderBy: { rating: 'desc' } })
    return (items || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      brand: r.brand,
      price: r.price,
      specs: r.specs,
      description: r.description,
      images: r.images ?? [],
      rating: r.rating ?? 0,
      createdAt: r.createdAt?.toISOString?.() ?? new Date().toISOString(),
    }))
  } catch {
    return []
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const minPrice = Number(searchParams.get('minPrice') ?? '0')
  const maxPrice = Number(searchParams.get('maxPrice') ?? '1000000')
  const purpose = (searchParams.get('purpose') ?? '').toLowerCase()
  const idParam = searchParams.get('id')
  const idsParam = searchParams.get('ids')

  // Handle single id via query: /api/laptops?id=123
  if (idParam) {
    const id = Number(idParam)
    if (Number.isNaN(id) || id < 0) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
    }

    const prismaItem = (await getFromPrismaByIds([id]))[0]
    if (prismaItem) return NextResponse.json(prismaItem)

    const source = laptops as DataLaptop[]
    const item = source[id]
    if (!item) return NextResponse.json({ error: 'Laptop not found' }, { status: 404 })

    return NextResponse.json(toApiLaptopFromJson(item, id))
  }

  // Handle multiple ids via query: /api/laptops?ids=1,2,3
  if (idsParam) {
    const ids = idsParam
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0)

    if (!ids.length) return NextResponse.json({ items: [] })

    const prismaItems = await getFromPrismaByIds(ids)
    if (prismaItems.length === ids.length) return NextResponse.json({ items: prismaItems })

    const source = laptops as DataLaptop[]
    const results = ids
      .map((id) => (source[id] ? toApiLaptopFromJson(source[id], id) : null))
      .filter(Boolean)

    return NextResponse.json({ items: results })
  }

  // Default list behavior (existing + enriched)
  // Try Prisma first; fall back to JSON dataset
  const prismaAll = await getFromPrismaAll()
  let items: ApiLaptop[]
  if (prismaAll.length) {
    items = prismaAll
      .filter((l) => l.price >= minPrice && l.price <= maxPrice)
      .filter((l) => (purpose ? String((l.specs as any)?.purposeTags || '').toLowerCase().includes(purpose) : true))
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 15)
  } else {
    items = (laptops as DataLaptop[])
      .map(toApiLaptopFromJson)
      .filter((l) => l.price >= minPrice && l.price <= maxPrice)
      .filter((l, idx) => {
        if (!purpose) return true
        const src = (laptops as DataLaptop[])[idx]
        return src.purposeTags.map((p) => p.toLowerCase()).includes(purpose)
      })
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 15)
  }

  return NextResponse.json({ items })
}

