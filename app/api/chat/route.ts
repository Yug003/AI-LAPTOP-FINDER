import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Support both formats:
    const messages =
      body.messages ||
      [
        ...(body.conversationHistory || []),
        { role: "user", content: body.message },
      ];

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
    };

    const chatMessages = [systemPrompt, ...messages];

    // Attempt GPT-4o-mini, fallback to GPT-4-turbo
    let completion;
    try {
      completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: chatMessages,
      });
    } catch (err) {
      console.warn("gpt-4o-mini failed, retrying with gpt-4-turbo...");
      completion = await client.chat.completions.create({
        model: "gpt-4-turbo",
        messages: chatMessages,
      });
    }

    const aiMessage = completion.choices?.[0]?.message?.content?.trim() || "Sorry, I couldn't generate a response.";

    return NextResponse.json({ reply: aiMessage });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      {
        reply:
          "There was an issue processing your request. Please try again later.",
      },
      { status: 500 }
    );
  }
}

export const runtime = "edge";
