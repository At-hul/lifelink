import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchHospitalsByCity } from "@/lib/places";

const MOCK_PLACE_RESULT = {
  place_id: "ChIJ_place1",
  name: "City General Hospital",
  formatted_address: "123 Main St, Mumbai, Maharashtra 400001, India",
  formatted_phone_number: "+91-22-1234-5678",
  rating: 4.2,
  photos: [{ photo_reference: "ref123" }],
};

const mockFetch = vi.fn();
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockReset();
  delete process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;
});

describe("searchHospitalsByCity", () => {
  it("returns [] when no API key is set", async () => {
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns [] when API key is the placeholder", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "AIza...";
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns [] when fetch response is not ok", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    mockFetch.mockResolvedValueOnce({ ok: false });
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toEqual([]);
  });

  it("returns [] when Places API status is not OK", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "ZERO_RESULTS", results: [] }),
    });
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toEqual([]);
  });

  it("returns [] on fetch network error", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    mockFetch.mockRejectedValueOnce(new Error("network error"));
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toEqual([]);
  });

  it("maps places results correctly", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "OK", results: [MOCK_PLACE_RESULT] }),
    });
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      placeId: "ChIJ_place1",
      name: "City General Hospital",
      address: "123 Main St, Mumbai, Maharashtra 400001, India",
      phone: "+91-22-1234-5678",
      rating: 4.2,
      source: "google",
    });
    expect(result[0].photoUrl).toContain("ref123");
  });

  it("handles results without photos", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "OK",
        results: [{ ...MOCK_PLACE_RESULT, photos: undefined }],
      }),
    });
    const result = await searchHospitalsByCity("Mumbai");
    expect(result[0].photoUrl).toBeUndefined();
  });

  it("caps results at 6", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    const manyResults = Array.from({ length: 10 }, (_, i) => ({
      ...MOCK_PLACE_RESULT,
      place_id: `place_${i}`,
      name: `Hospital ${i}`,
    }));
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "OK", results: manyResults }),
    });
    const result = await searchHospitalsByCity("Mumbai");
    expect(result).toHaveLength(6);
  });

  it("uses the city param when address parse fails", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY = "valid-key";
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "OK",
        results: [
          {
            ...MOCK_PLACE_RESULT,
            formatted_address: "NoCommas",
          },
        ],
      }),
    });
    const result = await searchHospitalsByCity("Delhi");
    expect(result[0].city).toBe("Delhi");
  });
});
