import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hospitals } from "@/lib/db/schema";
import { ilike } from "drizzle-orm";
import { searchHospitalsByCity } from "@/lib/places";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city");
  const query = searchParams.get("q");

  try {
    let dbResults;

    if (city) {
      dbResults = await db.query.hospitals.findMany({
        where: ilike(hospitals.city, `%${city}%`),
      });
    } else if (query) {
      dbResults = await db.query.hospitals.findMany({
        where: ilike(hospitals.name, `%${query}%`),
      });
    } else {
      dbResults = await db.query.hospitals.findMany();
    }

    // Enrich with Google Places results when searching by city
    const placesResults = city ? await searchHospitalsByCity(city) : [];

    // Merge: DB hospitals get source='db', Places hospitals that aren't already in DB get appended
    const dbNames = new Set(dbResults.map((h) => h.name.toLowerCase()));
    const uniquePlaces = placesResults.filter(
      (p) => !dbNames.has(p.name.toLowerCase())
    );

    return NextResponse.json({
      hospitals: dbResults.map((h) => ({ ...h, source: "db" })),
      placesHospitals: uniquePlaces,
    });
  } catch (err) {
    console.error("[hospitals]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
