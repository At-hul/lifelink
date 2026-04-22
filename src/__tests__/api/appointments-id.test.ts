import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockAuth = vi.fn();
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
    update: mockUpdate,
  },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeDelete(id: string) {
  return new NextRequest(`http://localhost/api/appointments/${id}`, {
    method: "DELETE",
  });
}

const SESSION = { user: { id: "user-1" } };

// ── Tests ──────────────────────────────────────────────────────────────────

describe("DELETE /api/appointments/[id]", () => {
  let DELETE: (
    req: NextRequest,
    ctx: { params: Promise<{ id: string }> }
  ) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/appointments/[id]/route");
    DELETE = mod.DELETE;
  });

  const makeCtx = (id: string) => ({
    params: Promise.resolve({ id }),
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await DELETE(makeDelete("slot-1"), makeCtx("slot-1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when appointment not found or not owned", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockReturnValueOnce(makeUpdateChain());
    mockReturning.mockResolvedValueOnce([]);

    const res = await DELETE(makeDelete("slot-99"), makeCtx("slot-99"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toMatch(/not found/i);
  });

  it("returns 200 with success on successful cancellation", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockReturnValueOnce(makeUpdateChain());
    mockReturning.mockResolvedValueOnce([
      { id: "slot-1", status: "available", bookedBy: null, notes: null },
    ]);

    const res = await DELETE(makeDelete("slot-1"), makeCtx("slot-1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it("returns 500 on db error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockUpdate.mockImplementationOnce(() => {
      throw new Error("db error");
    });

    const res = await DELETE(makeDelete("slot-1"), makeCtx("slot-1"));
    expect(res.status).toBe(500);
  });
});
