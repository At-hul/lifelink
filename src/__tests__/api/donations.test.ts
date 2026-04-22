import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockAuth = vi.fn();
const mockFindMany = vi.fn();
const mockReturning = vi.fn();
const mockValues = vi.fn(() => ({ returning: mockReturning }));
const mockInsert = vi.fn(() => ({ values: mockValues }));

vi.mock("@/lib/auth", () => ({ auth: mockAuth }));
vi.mock("@/lib/db", () => ({
  db: {
    query: {
      donations: { findMany: mockFindMany },
    },
    insert: mockInsert,
  },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

const SESSION = { user: { id: "user-1" } };

function makePost(body: object) {
  return new NextRequest("http://localhost/api/donations", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

const MOCK_DONATION = {
  id: "don-1",
  requestedBy: "user-1",
  isBehalf: false,
  type: "blood",
  flow: "seek",
  status: "pending",
  notes: null,
  createdAt: new Date().toISOString(),
};

// ── Tests ──────────────────────────────────────────────────────────────────

describe("GET /api/donations", () => {
  let GET: () => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/donations/route");
    GET = mod.GET;
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns the user's donations when authenticated", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindMany.mockResolvedValueOnce([MOCK_DONATION]);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.donations).toHaveLength(1);
    expect(body.donations[0].type).toBe("blood");
  });

  it("returns empty array when user has no donations", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindMany.mockResolvedValueOnce([]);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.donations).toHaveLength(0);
  });

  it("returns 500 on db error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindMany.mockRejectedValueOnce(new Error("db error"));
    const res = await GET();
    expect(res.status).toBe(500);
  });
});

describe("POST /api/donations", () => {
  let POST: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/donations/route");
    POST = mod.POST;
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await POST(makePost({ type: "blood", flow: "seek" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 when type is missing", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    const res = await POST(makePost({ flow: "seek" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/type and flow/i);
  });

  it("returns 400 when flow is missing", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    const res = await POST(makePost({ type: "blood" }));
    expect(res.status).toBe(400);
  });

  it("returns 201 with donation for self request", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockReturning.mockResolvedValueOnce([MOCK_DONATION]);

    const res = await POST(makePost({ type: "blood", flow: "seek" }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.donation.type).toBe("blood");
  });

  it("saves beneficiary info when isBehalf is true", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    const behalfDonation = {
      ...MOCK_DONATION,
      isBehalf: true,
      beneficiaryName: "Jane Doe",
      beneficiaryBloodGroup: "A+",
      beneficiaryRelation: "spouse",
      beneficiaryHospital: "Apollo Hospital",
    };
    mockReturning.mockResolvedValueOnce([behalfDonation]);

    const res = await POST(
      makePost({
        type: "blood",
        flow: "seek",
        isBehalf: true,
        beneficiaryName: "Jane Doe",
        beneficiaryBloodGroup: "A+",
        beneficiaryRelation: "spouse",
        beneficiaryHospital: "Apollo Hospital",
      })
    );
    expect(res.status).toBe(201);
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        isBehalf: true,
        beneficiaryName: "Jane Doe",
        beneficiaryBloodGroup: "A+",
      })
    );
  });

  it("clears beneficiary fields when isBehalf is false", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockReturning.mockResolvedValueOnce([MOCK_DONATION]);

    await POST(
      makePost({
        type: "organ",
        flow: "donate",
        isBehalf: false,
        beneficiaryName: "Should be ignored",
      })
    );

    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        isBehalf: false,
        beneficiaryName: null,
      })
    );
  });

  it("returns 500 on db error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockReturning.mockRejectedValueOnce(new Error("db error"));
    const res = await POST(makePost({ type: "blood", flow: "seek" }));
    expect(res.status).toBe(500);
  });
});
