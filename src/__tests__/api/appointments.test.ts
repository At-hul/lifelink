import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockAuth = vi.fn();
const mockFindFirst = vi.fn();
const mockFindMany = vi.fn();

// Chainable select mock: db.select().from().innerJoin().innerJoin().where() → array
const makeSelectChain = (result: unknown[]) => {
  const whereChain = { where: vi.fn().mockResolvedValue(result) };
  const innerJoinChain = { innerJoin: vi.fn(() => whereChain), where: vi.fn().mockResolvedValue(result) };
  // Support two innerJoin calls (for doctors + hospitals)
  innerJoinChain.innerJoin = vi.fn(() => innerJoinChain);
  const fromChain = { from: vi.fn(() => innerJoinChain) };
  return fromChain;
};

// Chainable update mock: db.update().set().where().returning() → array
const makeUpdateChain = (result: unknown[]) => ({
  set: vi.fn(() => ({
    where: vi.fn(() => ({
      returning: vi.fn().mockResolvedValue(result),
    })),
  })),
});

const mockSelect = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@/lib/auth", () => ({ auth: mockAuth }));

vi.mock("@/lib/db", () => ({
  db: {
    query: {
      appointmentSlots: {
        findFirst: mockFindFirst,
        findMany: mockFindMany,
      },
    },
    select: mockSelect,
    update: mockUpdate,
  },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeGet(params: Record<string, string>) {
  const url = new URL("http://localhost/api/appointments");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return new NextRequest(url.toString());
}

function makePost(body: object) {
  return new NextRequest("http://localhost/api/appointments", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

const SESSION = { user: { id: "user-1" } };

const MOCK_APPOINTMENT_ROW = {
  id: "slot-1",
  date: "2025-07-01",
  time: "09:00",
  status: "booked",
  notes: null,
  doctorName: "Dr. Smith",
  specialty: "Cardiology",
  hospitalName: "City Hospital",
  hospitalCity: "Mumbai",
};

// ── Tests ──────────────────────────────────────────────────────────────────

describe("GET /api/appointments", () => {
  let GET: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/appointments/route");
    GET = mod.GET;
  });

  it("returns 400 when no query params are given", async () => {
    const res = await GET(makeGet({}));
    expect(res.status).toBe(400);
  });

  it("returns 401 for ?mine=true when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await GET(makeGet({ mine: "true" }));
    expect(res.status).toBe(401);
  });

  it("returns appointments for ?mine=true when authenticated", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockSelect.mockReturnValueOnce(makeSelectChain([MOCK_APPOINTMENT_ROW]));

    const res = await GET(makeGet({ mine: "true" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.appointments).toHaveLength(1);
    expect(body.appointments[0].doctorName).toBe("Dr. Smith");
  });

  it("returns available slots for ?doctorId=xxx", async () => {
    mockFindMany.mockResolvedValueOnce([
      { id: "slot-2", date: "2025-07-02", time: "10:00", status: "available" },
    ]);

    const res = await GET(makeGet({ doctorId: "doc-1" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.slots).toHaveLength(1);
    expect(body.slots[0].status).toBe("available");
  });

  it("returns 500 on db error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockSelect.mockImplementationOnce(() => {
      throw new Error("db error");
    });
    const res = await GET(makeGet({ mine: "true" }));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/appointments", () => {
  let POST: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/appointments/route");
    POST = mod.POST;
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce(null);
    const res = await POST(makePost({ slotId: "slot-1" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 when slotId is missing", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    const res = await POST(makePost({}));
    expect(res.status).toBe(400);
  });

  it("returns 404 when slot does not exist", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockResolvedValueOnce(null);
    const res = await POST(makePost({ slotId: "nonexistent" }));
    expect(res.status).toBe(404);
  });

  it("returns 409 when slot is already booked", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockResolvedValueOnce({ id: "slot-1", status: "booked" });
    const res = await POST(makePost({ slotId: "slot-1" }));
    expect(res.status).toBe(409);
  });

  it("returns 409 when concurrent booking wins the race", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockResolvedValueOnce({ id: "slot-1", status: "available" });
    mockUpdate.mockReturnValueOnce(makeUpdateChain([])); // no rows returned = race lost

    const res = await POST(makePost({ slotId: "slot-1" }));
    expect(res.status).toBe(409);
  });

  it("returns 201 with booked appointment on success", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockResolvedValueOnce({ id: "slot-1", status: "available" });
    const bookedSlot = {
      id: "slot-1",
      status: "booked",
      bookedBy: "user-1",
      notes: "routine checkup",
    };
    mockUpdate.mockReturnValueOnce(makeUpdateChain([bookedSlot]));

    const res = await POST(makePost({ slotId: "slot-1", notes: "routine checkup" }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.appointment).toMatchObject({ id: "slot-1", status: "booked" });
  });

  it("returns 500 on db error", async () => {
    mockAuth.mockResolvedValueOnce(SESSION);
    mockFindFirst.mockRejectedValueOnce(new Error("db error"));
    const res = await POST(makePost({ slotId: "slot-1" }));
    expect(res.status).toBe(500);
  });
});
