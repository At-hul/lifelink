import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointmentSlots, doctors, hospitals } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";

// GET  /api/appointments?doctorId=... — available slots for a doctor
// GET  /api/appointments?mine=true   — current user's booked appointments
export async function GET(req: NextRequest) {
  const session = await auth();
  const { searchParams } = new URL(req.url);
  const doctorId = searchParams.get("doctorId");
  const mine = searchParams.get("mine");

  try {
    if (mine === "true") {
      if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const rows = await db
        .select({
          id: appointmentSlots.id,
          date: appointmentSlots.date,
          time: appointmentSlots.time,
          status: appointmentSlots.status,
          notes: appointmentSlots.notes,
          doctorName: doctors.name,
          specialty: doctors.specialty,
          hospitalName: hospitals.name,
          hospitalCity: hospitals.city,
        })
        .from(appointmentSlots)
        .innerJoin(doctors, eq(appointmentSlots.doctorId, doctors.id))
        .innerJoin(hospitals, eq(doctors.hospitalId, hospitals.id))
        .where(eq(appointmentSlots.bookedBy, session.user.id));

      return NextResponse.json({ appointments: rows });
    }

    if (doctorId) {
      const today = new Date().toISOString().split("T")[0];
      const rows = await db.query.appointmentSlots.findMany({
        where: and(
          eq(appointmentSlots.doctorId, doctorId),
          eq(appointmentSlots.status, "available"),
          gte(appointmentSlots.date, today)
        ),
        orderBy: (s, { asc }) => [asc(s.date), asc(s.time)],
      });
      return NextResponse.json({ slots: rows });
    }

    return NextResponse.json({ error: "Missing query param" }, { status: 400 });
  } catch (err) {
    console.error("[appointments GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/appointments — book a slot
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slotId, notes } = await req.json();
    if (!slotId) {
      return NextResponse.json({ error: "slotId required" }, { status: 400 });
    }

    const slot = await db.query.appointmentSlots.findFirst({
      where: eq(appointmentSlots.id, slotId),
    });

    if (!slot) return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    if (slot.status === "booked") {
      return NextResponse.json({ error: "Slot already booked" }, { status: 409 });
    }

    const [updated] = await db
      .update(appointmentSlots)
      .set({ status: "booked", bookedBy: session.user.id, notes })
      .where(and(eq(appointmentSlots.id, slotId), eq(appointmentSlots.status, "available")))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Slot already booked" }, { status: 409 });
    }

    return NextResponse.json({ appointment: updated }, { status: 201 });
  } catch (err) {
    console.error("[appointments POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
