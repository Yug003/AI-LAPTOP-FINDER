import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import laptops from '@/data/laptops.json'

type DataLaptop = {
  brand: string
  model: string
  price: number
  rating: number
  specs: Record<string, any>
  purposeTags: string[]
}

function toApiLaptopFromJson(l: DataLaptop, idx: number) {
  const name = `${l.brand} ${l.model}`
  const description = `${name} • ${l.specs.cpu}, ${l.specs.ram}, ${l.specs.storage}, ${l.specs.gpu}.`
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
    specs: l.specs,
    description,
    images,
    rating: l.rating,
    createdAt: new Date().toISOString(),
  }
}

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const id = Number(ctx.params.id)
  if (Number.isNaN(id) || id < 0) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  }

  try {
    const row = await (prisma as any).laptop.findUnique({ where: { id } })
    if (row) {
      return NextResponse.json({
        id: row.id,
        name: row.name,
        brand: row.brand,
        price: row.price,
        specs: row.specs,
        description: row.description,
        images: row.images ?? [],
        rating: row.rating ?? 0,
        createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
      })
    }
  } catch {}

  const source = laptops as DataLaptop[]
  const item = source[id]
  if (!item) return NextResponse.json({ error: 'Laptop not found' }, { status: 404 })

  return NextResponse.json(toApiLaptopFromJson(item, id))
}