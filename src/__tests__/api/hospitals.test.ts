import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockFindMany = vi.fn();
const mockSearchHospitalsByCity = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    query: {
      hospitals: { findMany: mockFindMany },
    },
  },
}));

vi.mock("@/lib/places", () => ({
  searchHospitalsByCity: mockSearchHospitalsByCity,
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeGet(params: Record<string, string> = {}) {
  const url = new URL("http://localhost/api/hospitals");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return new NextRequest(url.toString());
}

const DB_HOSPITAL = {
  id: "hosp-1",
  name: "City General Hospital",
  city: "Mumbai",
  address: "123 Main St",
  placeId: null,
  phone: null,
  imageUrl: null,
};

const PLACES_HOSPITAL = {
  placeId: "ChIJ_abc",
  name: "Apollo Hospital",
  city: "Mumbai",
  address: "456 Apollo Rd",
  source: "google" as const,
};

// ── Tests ──────────────────────────────────────────────────────────────────

describe("GET /api/hospitals", () => {
  let GET: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockSearchHospitalsByCity.mockResolvedValue([]);
    const mod = await import("@/app/api/hospitals/route");
    GET = mod.GET;
  });

  it("returns all hospitals with no params", async () => {
    mockFindMany.mockResolvedValueOnce([DB_HOSPITAL]);
    const res = await GET(makeGet());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.hospitals).toHaveLength(1);
    expect(body.hospitals[0].source).toBe("db");
    expect(body.placesHospitals).toHaveLength(0);
  });

  it("searches by city and merges places results", async () => {
    mockFindMany.mockResolvedValueOnce([DB_HOSPITAL]);
    mockSearchHospitalsByCity.mockResolvedValueOnce([PLACES_HOSPITAL]);

    const res = await GET(makeGet({ city: "Mumbai" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.hospitals).toHaveLength(1);
    expect(body.hospitals[0].source).toBe("db");
    expect(body.placesHospitals).toHaveLength(1);
    expect(body.placesHospitals[0].name).toBe("Apollo Hospital");
  });

  it("deduplicates places results that already exist in db", async () => {
    mockFindMany.mockResolvedValueOnce([DB_HOSPITAL]);
    // Same name as DB hospital → should be filtered out
    mockSearchHospitalsByCity.mockResolvedValueOnce([
      { ...PLACES_HOSPITAL, name: "City General Hospital" },
    ]);

    const res = await GET(makeGet({ city: "Mumbai" }));
    const body = await res.json();
    expect(body.placesHospitals).toHaveLength(0);
  });

  it("searches by name with ?q= param", async () => {
    mockFindMany.mockResolvedValueOnce([DB_HOSPITAL]);
    const res = await GET(makeGet({ q: "City" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.hospitals[0].name).toBe("City General Hospital");
    // Places not called for name search
    expect(mockSearchHospitalsByCity).not.toHaveBeenCalled();
  });

  it("returns 500 on db error", async () => {
    mockFindMany.mockRejectedValueOnce(new Error("db error"));
    const res = await GET(makeGet());
    expect(res.status).toBe(500);
  });
});
