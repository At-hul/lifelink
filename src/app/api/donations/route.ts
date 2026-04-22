import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { donations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await db.query.donations.findMany({
      where: eq(donations.requestedBy, session.user.id),
      orderBy: (d, { desc }) => [desc(d.createdAt)],
    });
    return NextResponse.json({ donations: rows });
  } catch (err) {
    console.error("[donations GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      isBehalf,
      beneficiaryName,
      beneficiaryBloodGroup,
      beneficiaryRelation,
      beneficiaryHospital,
      type,
      flow,
      notes,
    } = body;

    if (!type || !flow) {
      return NextResponse.json({ error: "type and flow are required" }, { status: 400 });
    }

    const [donation] = await db
      .insert(donations)
      .values({
        requestedBy: session.user.id,
        isBehalf: !!isBehalf,
        beneficiaryName: isBehalf ? beneficiaryName : null,
        beneficiaryBloodGroup: isBehalf ? beneficiaryBloodGroup : null,
        beneficiaryRelation: isBehalf ? beneficiaryRelation : null,
        beneficiaryHospital: isBehalf ? beneficiaryHospital : null,
        type,
        flow,
        notes,
      })
      .returning();

    return NextResponse.json({ donation }, { status: 201 });
  } catch (err) {
    console.error("[donations POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
