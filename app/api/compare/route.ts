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
    battery: string
  }
  purposeTags: string[]
}

export async function POST(request: Request) {
  try {
    const { laptopIds } = await request.json()

    if (!laptopIds || laptopIds.length < 2 || laptopIds.length > 3) {
      return NextResponse.json(
        { error: 'Please select 2 or 3 laptops to compare' },
        { status: 400 }
      )
    }

    // Find laptops by index
    const selectedLaptops = laptopIds
      .map((idx: number) => (laptops as Laptop[])[idx])
      .filter(Boolean)

    if (selectedLaptops.length !== laptopIds.length) {
      return NextResponse.json(
        { error: 'One or more laptops not found' },
        { status: 404 }
      )
    }

    // Prepare laptop data for AI
    const laptopsForAI = selectedLaptops
      .map(
        (l: Laptop, idx: number) =>
          `${idx + 1}. ${l.brand} ${l.model} - $${l.price}
   - Rating: ${l.rating}/5
   - CPU: ${l.specs.cpu}
   - GPU: ${l.specs.gpu}
   - RAM: ${l.specs.ram}
   - Storage: ${l.specs.storage}
   - Display: ${l.specs.display}″
   - Battery: ${l.specs.battery}
   - Best for: ${l.purposeTags.join(', ')}`
      )
      .join('\n\n')

    // Generate AI comparison summary
    let summary = ''

    if (!process.env.OPENAI_API_KEY) {
      // Fallback summary
      summary = `Comparison Summary:\n\n${selectedLaptops.map((l: Laptop, idx: number) => 
        `Laptop ${idx + 1} - ${l.brand} ${l.model}: A solid option at $${l.price} with ${l.specs.ram} RAM, ${l.specs.storage}, and ${l.specs.gpu}. Best suited for ${l.purposeTags.join(' and ')}.`
      ).join('\n\n')}`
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
                  'You are a helpful tech assistant that compares laptops objectively, highlighting pros and cons of each, and recommending which laptop fits best for different types of users.',
              },
              {
                role: 'user',
                content: `Compare these laptops and provide a comprehensive summary:

${laptopsForAI}

Please provide:
1. Brief overview of each laptop's strengths
2. Key differences between them
3. Which laptop is best for different user types (gaming, office work, students, creators, etc.)
4. Pros and cons for each

Keep it concise but informative (200-300 words total), suitable for beginners.`,
              },
            ],
            temperature: 0.7,
            max_tokens: 600,
          })
        } catch (err) {
          console.warn("gpt-4o-mini failed, retrying with gpt-4o...");
          completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [
              {
                role: 'system',
                content:
                  'You are a helpful tech assistant that compares laptops objectively, highlighting pros and cons of each, and recommending which laptop fits best for different types of users.',
              },
              {
                role: 'user',
                content: `Compare these laptops and provide a comprehensive summary:

${laptopsForAI}

Please provide:
1. Brief overview of each laptop's strengths
2. Key differences between them
3. Which laptop is best for different user types (gaming, office work, students, creators, etc.)
4. Pros and cons for each

Keep it concise but informative (200-300 words total), suitable for beginners.`,
              },
            ],
            temperature: 0.7,
            max_tokens: 600,
          })
        }

        summary = completion.choices[0]?.message?.content || ''
      } catch (aiError: any) {
        console.error('OpenAI API error:', aiError.message)
        // Fallback summary
        summary = `Comparison Summary:\n\n${selectedLaptops.map((l: Laptop, idx: number) => 
          `Laptop ${idx + 1} - ${l.brand} ${l.model}: $${l.price} with ${l.specs.cpu}, ${l.specs.gpu}, ${l.specs.ram}, ${l.specs.storage}. Suitable for ${l.purposeTags.join(' and ')}.`
        ).join('\n\n')}`
      }
    }

    return NextResponse.json({
      laptops: selectedLaptops,
      summary,
    })
  } catch (error: any) {
    console.error('Comparison error:', error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to compare laptops' },
      { status: 500 }
    )
  }
}

