import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockAuth = vi.fn();
const mockFetch = vi.fn();

vi.mock("@/lib/auth", () => ({ auth: mockAuth }));
global.fetch = mockFetch;

// ── Helpers ────────────────────────────────────────────────────────────────

const SESSION = { user: { id: "user-1" } };

const USER_MESSAGES = [{ role: "user", content: "I have a headache" }];

function makePost(body: object) {
  return new NextRequest("http://localhost/api/chat", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

function mockOpenRouterOk(content: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content } }],
    }),
    text: async () => "",
  };
}

function mockOpenRouterRateLimit() {
  return {
    ok: false,
    status: 429,
    json: async () => ({}),
    text: async () => "rate limited",
  };
}

function mockOpenRouterError(msg: string) {
  return {
    ok: false,
    status: 500,
    json: async () => ({}),
    text: async () => msg,
  };
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("POST /api/chat", () => {
  let POST: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/chat/route");
    POST = mod.POST;
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(401);
  });

  it("returns 200 with AI message on first model success", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch.mockResolvedValueOnce(
      mockOpenRouterOk("Please consult a doctor for headache symptoms.")
    );

    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toContain("Please consult");
  });

  it("falls back to second model when first is rate-limited", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch
      .mockResolvedValueOnce(mockOpenRouterRateLimit())
      .mockResolvedValueOnce(mockOpenRouterOk("Fallback response from model 2."));

    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toContain("Fallback response");
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("returns 502 when all models are rate-limited", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch
      .mockResolvedValueOnce(mockOpenRouterRateLimit())
      .mockResolvedValueOnce(mockOpenRouterRateLimit());

    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error).toMatch(/unavailable/i);
  });

  it("returns 502 when all models return errors", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch
      .mockResolvedValueOnce(mockOpenRouterError("server error"))
      .mockResolvedValueOnce(mockOpenRouterError("another error"));

    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(502);
  });

  it("falls back to second model when first returns a non-rate-limit error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch
      .mockResolvedValueOnce(mockOpenRouterError("Model unavailable"))
      .mockResolvedValueOnce(mockOpenRouterOk("Second model works."));

    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toBe("Second model works.");
  });

  it("includes the system prompt in the OpenRouter request", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch.mockResolvedValueOnce(mockOpenRouterOk("response"));

    await POST(makePost({ messages: USER_MESSAGES }));

    const fetchCall = mockFetch.mock.calls[0];
    const requestBody = JSON.parse(fetchCall[1].body);
    expect(requestBody.messages[0].role).toBe("system");
    expect(requestBody.messages[0].content).toContain("LifeLink AI");
    // User message appended after system prompt
    expect(requestBody.messages[1]).toEqual(USER_MESSAGES[0]);
  });

  it("returns 500 on unexpected error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFetch.mockRejectedValueOnce(new Error("network failure"));

    const res = await POST(makePost({ messages: USER_MESSAGES }));
    expect(res.status).toBe(500);
  });
});
