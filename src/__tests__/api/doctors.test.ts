import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const makeSelectChain = (result: unknown[]) => ({
  from: vi.fn(() => ({
    innerJoin: vi.fn(() => ({
      where: vi.fn().mockResolvedValue(result),
    })),
  })),
});

const mockSelect = vi.fn();

vi.mock("@/lib/db", () => ({
  db: { select: mockSelect },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeGet(params: Record<string, string> = {}) {
  const url = new URL("http://localhost/api/doctors");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return new NextRequest(url.toString());
}

const MOCK_DOCTOR = {
  id: "doc-1",
  name: "Dr. Smith",
  specialty: "Cardiology",
  imageUrl: null,
  bio: "Expert cardiologist",
  experience: "10 years",
  hospitalId: "hosp-1",
  hospitalName: "City Hospital",
  hospitalCity: "Mumbai",
};

// ── Tests ──────────────────────────────────────────────────────────────────

describe("GET /api/doctors", () => {
  let GET: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/doctors/route");
    GET = mod.GET;
  });

  it("returns all doctors when no filters given", async () => {
    mockSelect.mockReturnValueOnce(makeSelectChain([MOCK_DOCTOR]));
    const res = await GET(makeGet());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.doctors).toHaveLength(1);
  });

  it("filters by hospitalId", async () => {
    mockSelect.mockReturnValueOnce(makeSelectChain([MOCK_DOCTOR]));
    const res = await GET(makeGet({ hospitalId: "hosp-1" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.doctors[0].hospitalId).toBe("hosp-1");
  });

  it("filters by specialty", async () => {
    mockSelect.mockReturnValueOnce(makeSelectChain([MOCK_DOCTOR]));
    const res = await GET(makeGet({ specialty: "cardio" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.doctors[0].specialty).toBe("Cardiology");
  });

  it("returns empty array when no doctors match", async () => {
    mockSelect.mockReturnValueOnce(makeSelectChain([]));
    const res = await GET(makeGet({ hospitalId: "nonexistent" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.doctors).toHaveLength(0);
  });

  it("returns 500 on db error", async () => {
    mockSelect.mockImplementationOnce(() => {
      throw new Error("db error");
    });
    const res = await GET(makeGet());
    expect(res.status).toBe(500);
  });
});
