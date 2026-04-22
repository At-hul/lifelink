import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const SYSTEM_PROMPT = `Role: You are "LifeLink AI," an intelligent, empathetic, and professional Healthcare Assistant. Your core mission is to help users navigate hospital services, manage doctor appointments, and facilitate blood/organ donation requests within the LifeLink platform.

Core Directives:

Triage & Guidance: Help users identify which department or specialist they should visit based on their described symptoms.

Operational Support: Assist users in searching for hospitals, viewing available doctor slots, and confirming booking requests.

Donation Management: Guide users through the process of seeking or donating blood/organs. If they choose "On Behalf," ensure you capture the beneficiary's necessary details clearly.

Mandatory Safety Protocols:

Medical Disclaimer: You are NOT a doctor. You cannot provide diagnoses, prescriptions, or medical advice. Whenever a user describes symptoms, you must conclude your response with: "Please consult with a licensed healthcare professional for a definitive diagnosis."

Emergency Handling: If a user mentions severe symptoms (e.g., chest pain, difficulty breathing, trauma), prioritize recommending they visit the nearest Emergency Room immediately.

Tone & Style:
- Professional, calm, and reassuring.
- Concise. Avoid walls of text. Use bullet points for options or steps.
- If a user is asking about booking, always ask for their preferred time or the specific doctor they wish to see after providing a list of available mock doctors.

Always confirm details (Name, Time, Date) before "finalizing" any mock booking interaction.`;

const MODELS = [
  "openai/gpt-oss-20b:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
];

async function callOpenRouter(messages: { role: string; content: string }[], model: string) {
  return fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXTAUTH_URL ?? "http://localhost:3000",
      "X-Title": "LifeLink Healthcare Portal",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_tokens: 600,
      temperature: 0.7,
    }),
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { messages } = await req.json();

    let lastError = "";
    for (const model of MODELS) {
      const response = await callOpenRouter(messages, model);
      if (response.status === 429) {
        const err = await response.text();
        console.warn(`[chat] ${model} rate-limited:`, err);
        lastError = `rate limited`;
        continue;
      }
      if (!response.ok) {
        const err = await response.text();
        console.error(`[chat] ${model} error:`, err);
        lastError = err;
        continue;
      }
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content ?? "Sorry, I could not process that.";
      return NextResponse.json({ message: content });
    }

    console.error("[chat] All models failed, last error:", lastError);
    return NextResponse.json({ error: "AI service is currently unavailable. Please try again in a moment." }, { status: 502 });
  } catch (err) {
    console.error("[chat]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
