import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockFindFirst = vi.fn();
const mockReturning = vi.fn();
const mockValues = vi.fn(() => ({ returning: mockReturning }));
const mockInsert = vi.fn(() => ({ values: mockValues }));

vi.mock("@/lib/db", () => ({
  db: {
    query: {
      users: { findFirst: mockFindFirst },
    },
    insert: mockInsert,
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn().mockResolvedValue("hashed_password"),
    compare: vi.fn(),
  },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeRequest(body: object) {
  return new NextRequest("http://localhost/api/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("POST /api/auth/register", () => {
  let handler: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/auth/register/route");
    handler = mod.POST;
  });

  it("returns 400 when name is missing", async () => {
    const res = await handler(makeRequest({ email: "a@b.com", password: "pw" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/missing/i);
  });

  it("returns 400 when email is missing", async () => {
    const res = await handler(makeRequest({ name: "Alice", password: "pw" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const res = await handler(makeRequest({ name: "Alice", email: "a@b.com" }));
    expect(res.status).toBe(400);
  });

  it("returns 409 when email is already registered", async () => {
    mockFindFirst.mockResolvedValueOnce({ id: "existing-id", email: "a@b.com" });
    const res = await handler(
      makeRequest({ name: "Alice", email: "a@b.com", password: "pw" })
    );
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toMatch(/already registered/i);
  });

  it("returns 201 with the new user on success", async () => {
    mockFindFirst.mockResolvedValueOnce(null);
    mockReturning.mockResolvedValueOnce([
      { id: "new-id", name: "Alice", email: "a@b.com", role: "patient" },
    ]);

    const res = await handler(
      makeRequest({
        name: "Alice",
        email: "a@b.com",
        password: "secret",
        role: "patient",
        bloodGroup: "O+",
        phone: "1234567890",
      })
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.user).toMatchObject({ name: "Alice", email: "a@b.com" });
  });

  it("defaults role to patient when not supplied", async () => {
    mockFindFirst.mockResolvedValueOnce(null);
    mockReturning.mockResolvedValueOnce([
      { id: "new-id", name: "Bob", email: "b@b.com", role: "patient" },
    ]);

    const res = await handler(
      makeRequest({ name: "Bob", email: "b@b.com", password: "pw" })
    );
    expect(res.status).toBe(201);
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({ role: "patient" })
    );
  });

  it("returns 500 on unexpected db error", async () => {
    mockFindFirst.mockRejectedValueOnce(new Error("db error"));
    const res = await handler(
      makeRequest({ name: "Alice", email: "a@b.com", password: "pw" })
    );
    expect(res.status).toBe(500);
  });
});
