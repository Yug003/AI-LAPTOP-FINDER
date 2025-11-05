import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  // Robust body parsing with graceful fallbacks for non-JSON payloads
  let body: any = {};
  try {
    const ct = req.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      body = await req.json();
    } else {
      const raw = await req.text();
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        // Treat raw text as the message if it isn't valid JSON
        body = { message: raw };
      }
    }
  } catch (_err) {
    return NextResponse.json(
      { reply: 'Invalid request body. Expecting JSON with a "message" field.' },
      { status: 400 }
    );
  }

  // Normalize input into an OpenAI-compatible messages array
  const userMessage: string | undefined = typeof body?.message === "string" ? body.message : undefined;
  const conversationHistory = Array.isArray(body?.conversationHistory) ? body.conversationHistory : [];
  const incomingMessages = Array.isArray(body?.messages) ? body.messages : null;
  const messages = incomingMessages ?? [
    ...conversationHistory,
    ...(userMessage ? [{ role: "user", content: userMessage }] : []),
  ];

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { reply: "Please provide a message or messages array." },
      { status: 400 }
    );
  }

  // Define system prompt
  const systemPrompt = {
    role: "system",
    content: `
You are an expert assistant on laptops, PCs, and tech devices.
Your job:
- Compare laptop specs clearly and fairly.
- Recommend models for various budgets and use cases (gaming, study, work, etc.).
- Explain specs in simple, friendly language.
- If unsure, politely say so and guide the user to clarify.

Answer all questions about laptops, processors, graphics cards, RAM, and related technology.
Never say "encountered an error processing your request".
Always try to help constructively.
    `,
  } as const;

  const chatMessages = [systemPrompt, ...messages];

  // Attempt GPT-4o-mini, fallback to GPT-4-turbo
  try {
    let completion;
    let modelUsed = "gpt-4o-mini";
    
    try {
      completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: chatMessages,
      });
    } catch (err) {
      console.warn("gpt-4o-mini failed, retrying with gpt-4o...");
      modelUsed = "gpt-4o";
      completion = await client.chat.completions.create({
        model: "gpt-4o",
        messages: chatMessages,
      });
    }

    const aiMessage = completion.choices?.[0]?.message?.content?.trim() ||
      "Sorry, I couldn't generate a response.";
    
    const tokensUsed = completion.usage?.total_tokens || 0;

    // Return structured response that works for both interfaces
    return NextResponse.json({ 
      reply: aiMessage,
      response: aiMessage, // For compatibility with chat page
      tokensUsed,
      model: modelUsed
    });
  } catch (error) {
    console.error("Chat API error:", error);
    
    // Check if it's a quota exceeded error
    const errorMessage = (error as any)?.message || '';
    const isQuotaError = errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('billing');
    
    let fallbackMessage = "There was an issue processing your request. Please try again later.";
    
    if (isQuotaError) {
      // Provide helpful laptop advice as fallback
      const userMessage = typeof body?.message === 'string' ? body.message.toLowerCase() : '';
      
      if (userMessage.includes('gaming')) {
        fallbackMessage = "For gaming laptops, look for: RTX 4060/4070 GPU, 16GB+ RAM, and fast SSD storage. Consider laptops with good cooling systems. Popular choices include ASUS ROG, MSI Gaming, and Alienware series.";
      } else if (userMessage.includes('student') || userMessage.includes('study')) {
        fallbackMessage = "For students, prioritize: 8-12 hours battery life, lightweight design (under 3lbs), 8-16GB RAM, and SSD storage. Great options include MacBook Air, Dell XPS 13, or ThinkPad X1 Carbon.";
      } else if (userMessage.includes('budget') || userMessage.includes('cheap')) {
        fallbackMessage = "For budget laptops: Look for Ryzen 5 or Intel i5 processors, 8GB RAM (upgradeable), 256GB SSD minimum. Consider refurbished ThinkPads, Acer Aspire series, or ASUS VivoBook.";
      } else if (userMessage.includes('work') || userMessage.includes('office')) {
        fallbackMessage = "For work laptops: Intel i5/i7 or AMD Ryzen 5/7, 16GB RAM, good display quality, and professional build. Consider ThinkPad T series, Dell Latitude, or HP EliteBook.";
      } else if (userMessage.includes('compare')) {
        fallbackMessage = "When comparing laptops, focus on: 1) Processor performance for your tasks, 2) RAM amount (8GB minimum, 16GB+ preferred), 3) Storage type (SSD over HDD), 4) Display quality, 5) Battery life, and 6) Build quality.";
      } else {
        fallbackMessage = "I'm currently experiencing high demand. For laptop advice: Consider your primary use case (gaming, work, study), budget range, and preferred features like battery life or portability. Feel free to ask specific questions!";
      }
    }
    
    return NextResponse.json(
      { 
        reply: fallbackMessage,
        response: fallbackMessage,
        tokensUsed: 0,
        model: "fallback"
      },
      { status: 200 } // Return 200 for fallback responses
    );
  }
}

export const runtime = "edge";
