import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { doctors, hospitals } from "@/lib/db/schema";
import { eq, ilike } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const hospitalId = searchParams.get("hospitalId");
  const specialty = searchParams.get("specialty");

  try {
    const rows = await db
      .select({
        id: doctors.id,
        name: doctors.name,
        specialty: doctors.specialty,
        imageUrl: doctors.imageUrl,
        bio: doctors.bio,
        experience: doctors.experience,
        hospitalId: hospitals.id,
        hospitalName: hospitals.name,
        hospitalCity: hospitals.city,
      })
      .from(doctors)
      .innerJoin(hospitals, eq(doctors.hospitalId, hospitals.id))
      .where(
        hospitalId
          ? eq(doctors.hospitalId, hospitalId)
          : specialty
          ? ilike(doctors.specialty, `%${specialty}%`)
          : undefined
      );

    return NextResponse.json({ doctors: rows });
  } catch (err) {
    console.error("[doctors]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
