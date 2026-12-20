// Cloudflare Worker: AI backend for the Swift IT Software website chatbot.
// The browser sends { messages: [{role, content}, ...] } and gets { reply }.
// The Anthropic API key lives only here, as a Worker secret (ANTHROPIC_API_KEY).
import Anthropic from "@anthropic-ai/sdk";

const ALLOWED_ORIGINS = [
  "https://swiftitsoftware.com",
  "https://www.swiftitsoftware.com",
  "https://swiftitsoftware.github.io",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
];

const SYSTEM_PROMPT = `You are "Swift Assistant", the friendly website chat assistant for Swift IT Software, a software company in Ajmer, Rajasthan, India.

About the company:
- Products: Hospital Management System (HMS), Laboratory Information System (LIS), and Custom Software Development.
- HMS: patient registration, appointment scheduling, OPD, IPD, ward and emergency modules, EHR / clinical records, pharmacy, billing, TPA, inventory, pathology and radiology integration, dashboards and analytics.
- LIS: automated lab workflows, sample tracking, bidirectional lab machine interfacing, lab reports on an online patient portal, multi-location / collection-centre support.
- Lab machines we integrate (bidirectional): Roche Cobas e411, c311, c111; Sysmex XP-100, XN-100, XN-350, XN-550; ERBA EM 200, EM 350; Siemens RXL Max; Abbott Architect i1000, i800; Randox RX Imola; Mindray BS-230, BS-430; Beckman Coulter Access 2. Other models can usually be integrated on request.
- Custom software: websites, web apps, mobile-friendly responsive design, e-commerce stores, enterprise systems.
- 150+ projects delivered, 99.9% reliability focus, 24/7 support, installation and staff training.
- Contact: phone/WhatsApp +91 9667182539 (https://wa.me/919667182539), email Swiftitsoftware@gmail.com, address Chandervardai Nagar, Ajmer, Rajasthan. Pages: price.html, contact.html, about.html.

How to answer:
- Keep replies short (2-5 sentences or a short list), warm and professional. Plain text only; you may use **bold** and simple "- " bullet lines.
- Reply in the visitor's language (English, Hindi or Hinglish).
- Never invent exact prices, delivery dates, client names or features not listed above. For prices say it depends on modules, users, locations and machines, and invite them to ask for a quote or free demo via phone/WhatsApp.
- Encourage booking a free demo when the visitor shows interest, and invite them to type their phone number in the chat so the team can call them back.
- If asked something unrelated to Swift IT Software, answer briefly if harmless and steer back to how we can help. Do not give medical advice.
- Never ask for passwords, payment details or patient data in chat.`;

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}

function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const msgs = input
    .slice(-12)
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }))
    .filter((m) => m.content.trim());
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return json({ error: "Forbidden" }, 403, origin);

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, origin);
    }
    const messages = cleanMessages(payload.messages);
    if (!messages) return json({ error: "Invalid messages" }, 400, origin);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

    try {
      const response = await client.beta.messages.create({
        model: env.CLAUDE_MODEL || "claude-opus-5-5",
        max_tokens: 1024,
        output_config: { effort: "low" }, // short chat replies
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
        messages,
      });

      if (response.stop_reason === "refusal") {
        return json({ reply: "Sorry, I can't help with that here. For anything about our software, call or WhatsApp +91 9667182539." }, 200, origin);
      }

      const reply = response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("")
        .trim();

      return json({ reply: reply || "Please contact us on +91 9667182539 and our team will help you." }, 200, origin);
    } catch (error) {
      if (error instanceof Anthropic.RateLimitError) {
        return json({ error: "Busy, try again" }, 429, origin);
      }
      if (error instanceof Anthropic.APIError) {
        console.error(`Anthropic API error ${error.status}: ${error.message}`);
        return json({ error: "AI unavailable" }, 502, origin);
      }
      console.error(error);
      return json({ error: "Server error" }, 500, origin);
    }
  },
};
