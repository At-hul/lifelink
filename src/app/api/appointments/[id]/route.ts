import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointmentSlots } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const [updated] = await db
      .update(appointmentSlots)
      .set({ status: "available", bookedBy: null, notes: null })
      .where(
        and(
          eq(appointmentSlots.id, id),
          eq(appointmentSlots.bookedBy, session.user.id)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Appointment not found or not yours" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[appointments DELETE]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
