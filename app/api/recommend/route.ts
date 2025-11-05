import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import laptops from '@/data/laptops.json'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

type Laptop = {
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
  }
  purposeTags: string[]
}

export async function POST(request: Request) {
  try {
    const { minPrice, maxPrice, purpose } = await request.json()

    // Validate input
    if (!minPrice || !maxPrice) {
      return NextResponse.json(
        { error: 'minPrice and maxPrice are required' },
        { status: 400 }
      )
    }

    // Filter laptops based on criteria
    const filtered = (laptops as Laptop[])
      .filter((l) => l.price >= minPrice && l.price <= maxPrice)
      .filter((l) =>
        purpose
          ? l.purposeTags.map((p) => p.toLowerCase()).includes(purpose.toLowerCase())
          : true
      )
      .slice(0, 15)

    if (filtered.length === 0) {
      return NextResponse.json({
        items: [],
        message: 'No laptops found matching your criteria',
      })
    }

    // Prepare laptop list for AI
    const laptopsForAI = filtered
      .map(
        (l, idx) =>
          `${idx + 1}. ${l.brand} ${l.model} - $${l.price} (Rating: ${l.rating}/5)
     Specs: ${l.specs.cpu}, ${l.specs.ram}, ${l.specs.storage}, ${l.specs.gpu}, ${l.specs.display}"
     Purposes: ${l.purposeTags.join(', ')}`
      )
      .join('\n\n')

    // Generate AI recommendations
    let aiRecommendations = []
    
    if (!process.env.OPENAI_API_KEY) {
      // Fallback: Return filtered results with simple descriptions if no API key
      aiRecommendations = filtered.map((laptop) => ({
        laptop,
        rank: laptop.rating,
        explanation: `${laptop.brand} ${laptop.model} is a solid choice with ${laptop.specs.ram} RAM, ${laptop.specs.storage}, and a ${laptop.specs.display}" display. Priced at $${laptop.price}, it's well-suited for ${laptop.purposeTags.join(' and ')}.`,
      }))
    } else {
      try {
        let completion;
        try {
          completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
            {
              role: 'system',
              content:
                'You are a helpful tech assistant that explains laptops in simple, beginner-friendly language. Focus on practical benefits and use cases.',
            },
            {
              role: 'user',
              content: `Given the following laptops within a budget of $${minPrice} - $${maxPrice}${purpose ? ` for ${purpose}` : ''}, please:
1. Rank them from best to worst for the user's needs
2. Provide a brief, easy-to-understand explanation for each laptop explaining why it's good (1-2 sentences)
3. Use simple language suitable for beginners

Laptops:
${laptopsForAI}

Return ONLY a JSON array with this exact structure:
[
  {
    "index": 1,
    "explanation": "brief explanation here"
  },
  {
    "index": 2,
    "explanation": "brief explanation here"
  }
]

Where index corresponds to the laptop number in the list above.`,
            },
          ],
          temperature: 0.7,
          max_tokens: 1500,
        })
        } catch (err) {
          console.warn("gpt-4o-mini failed, retrying with gpt-4o...");
          completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [
              {
                role: 'system',
                content:
                  'You are a helpful tech assistant that explains laptops in simple, beginner-friendly language. Focus on practical benefits and use cases.',
              },
              {
                role: 'user',
                content: `Given the following laptops within a budget of $${minPrice} - $${maxPrice}${purpose ? ` for ${purpose}` : ''}, please:
1. Rank them from best to worst for the user's needs
2. Provide a brief, easy-to-understand explanation for each laptop explaining why it's good (1-2 sentences)
3. Use simple language suitable for beginners

Laptops:
${laptopsForAI}

Return ONLY a JSON array with this exact structure:
[
  {
    "index": 1,
    "explanation": "brief explanation here"
  },
  {
    "index": 2,
    "explanation": "brief explanation here"
  }
]

Where index corresponds to the laptop number in the list above.`,
              },
            ],
            temperature: 0.7,
            max_tokens: 1500,
          })
        }

        const aiResponse = completion.choices[0]?.message?.content || ''
        const recommendations = JSON.parse(aiResponse)
        
        // Match AI recommendations with laptops
        aiRecommendations = recommendations.map((rec: any) => {
          const laptopIndex = rec.index - 1
          if (laptopIndex >= 0 && laptopIndex < filtered.length) {
            return {
              laptop: filtered[laptopIndex],
              rank: rec.index,
              explanation: rec.explanation,
            }
          }
          return null
        }).filter(Boolean)
        
        // Add any laptops not in AI response (fallback)
        recommendations.forEach((rec: any) => {
          const idx = rec.index - 1
          if (idx < 0 || idx >= filtered.length) return
        })
        
        // Add remaining laptops if any
        if (aiRecommendations.length < filtered.length) {
          const coveredIndices = new Set(aiRecommendations.map((r: any) => filtered.indexOf(r.laptop)))
          filtered.forEach((laptop, idx) => {
            if (!coveredIndices.has(idx)) {
              aiRecommendations.push({
                laptop,
                rank: filtered.length + 1,
                explanation: `${laptop.brand} ${laptop.model} is a reliable option with good performance for its price point.`,
              })
            }
          })
        }
      } catch (aiError: any) {
        console.error('OpenAI API error:', aiError.message)
        // Fallback to simple recommendations
        aiRecommendations = filtered.map((laptop, idx) => ({
          laptop,
          rank: idx + 1,
          explanation: `${laptop.brand} ${laptop.model} is a solid choice with ${laptop.specs.ram} RAM, ${laptop.specs.storage}, and a ${laptop.specs.display}" display.`,
        }))
      }
    }

    return NextResponse.json({ items: aiRecommendations })
  } catch (error: any) {
    console.error('Recommendation error:', error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to generate recommendations' },
      { status: 500 }
    )
  }
}

