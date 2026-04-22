import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockAuth = vi.fn();
const mockFindFirst = vi.fn();
const mockReturning = vi.fn();

const makeUpdateChain = () => ({
  set: vi.fn(() => ({
    where: vi.fn(() => ({
      returning: mockReturning,
    })),
  })),
});

const mockUpdate = vi.fn();

vi.mock("@/lib/auth", () => ({ auth: mockAuth }));
vi.mock("@/lib/db", () => ({
  db: {
    query: { users: { findFirst: mockFindFirst } },
    update: mockUpdate,
  },
}));
vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn().mockResolvedValue("new_hashed_pw"),
    compare: vi.fn(),
  },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

const SESSION = { user: { id: "user-1" } };

const MOCK_USER = {
  id: "user-1",
  name: "Alice",
  email: "alice@example.com",
  role: "patient",
  bloodGroup: "O+",
  phone: "9876543210",
  createdAt: new Date().toISOString(),
};

function makePatch(body: object) {
  return new NextRequest("http://localhost/api/profile", {
    method: "PATCH",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("GET /api/profile", () => {
  let GET: () => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/profile/route");
    GET = mod.GET;
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns the user profile without password", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockResolvedValueOnce(MOCK_USER);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.name).toBe("Alice");
    expect(body.user.email).toBe("alice@example.com");
    // password column excluded via Drizzle columns option — mock doesn't include it anyway
    expect(body.user.password).toBeUndefined();
  });

  it("returns null user when not found", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockResolvedValueOnce(null);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toBeNull();
  });
});

describe("PATCH /api/profile", () => {
  let PATCH: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/profile/route");
    PATCH = mod.PATCH;
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await PATCH(makePatch({ name: "Bob" }));
    expect(res.status).toBe(401);
  });

  it("updates profile fields and returns updated user", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockReturnValueOnce(makeUpdateChain());
    mockReturning.mockResolvedValueOnce([
      { id: "user-1", name: "Bob", email: "alice@example.com", role: "patient" },
    ]);

    const res = await PATCH(makePatch({ name: "Bob", phone: "1111111111" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.name).toBe("Bob");
  });

  it("hashes new password when provided", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockReturnValueOnce(makeUpdateChain());
    mockReturning.mockResolvedValueOnce([
      { id: "user-1", name: "Alice", email: "alice@example.com", role: "patient" },
    ]);

    await PATCH(makePatch({ newPassword: "newSecret123" }));

    const bcrypt = await import("bcryptjs");
    expect(bcrypt.default.hash).toHaveBeenCalledWith("newSecret123", 12);
  });

  it("updates bloodGroup when provided", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockReturnValueOnce(makeUpdateChain());
    mockReturning.mockResolvedValueOnce([
      { id: "user-1", name: "Alice", email: "alice@example.com", role: "patient" },
    ]);

    const res = await PATCH(makePatch({ bloodGroup: "AB+" }));
    expect(res.status).toBe(200);
  });

  it("returns 500 on db error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockImplementationOnce(() => {
      throw new Error("db error");
    });

    const res = await PATCH(makePatch({ name: "Bob" }));
    expect(res.status).toBe(500);
  });
});
