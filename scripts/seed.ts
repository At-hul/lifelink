import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/lib/db/schema";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

const TIMES = ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM"];

function nextNDates(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });
}

async function seed() {
  console.log("🌱 Seeding database...");

  // ── Hospitals ──────────────────────────────────────────────────────────────
  const [h1, h2, h3, h4] = await db
    .insert(schema.hospitals)
    .values([
      {
        name: "City General Hospital",
        city: "Mumbai",
        address: "12 Main Street, Andheri West, Mumbai",
        phone: "+91-22-1234-5678",
        imageUrl: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=400",
      },
      {
        name: "Sunrise Clinic",
        city: "Mumbai",
        address: "45 Park Avenue, Bandra East, Mumbai",
        phone: "+91-22-9876-5432",
        imageUrl: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400",
      },
      {
        name: "Apollo Metro Hospital",
        city: "Delhi",
        address: "78 Ring Road, Saket, Delhi",
        phone: "+91-11-4567-8901",
        imageUrl: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=400",
      },
      {
        name: "Fortis Care Center",
        city: "Bangalore",
        address: "23 Koramangala, Bangalore",
        phone: "+91-80-3456-7890",
        imageUrl: "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=400",
      },
    ])
    .returning();

  console.log("✅ Hospitals seeded");

  // ── Doctors ────────────────────────────────────────────────────────────────
  const doctorRows = await db
    .insert(schema.doctors)
    .values([
      // City General Hospital — h1
      {
        hospitalId: h1.id,
        name: "Dr. Arjun Mehta",
        specialty: "Cardiologist",
        bio: "15 years of experience in interventional cardiology.",
        experience: "15 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=arjun",
      },
      {
        hospitalId: h1.id,
        name: "Dr. Priya Sharma",
        specialty: "Dentist",
        bio: "Expert in cosmetic and restorative dentistry.",
        experience: "10 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=priya",
      },
      {
        hospitalId: h1.id,
        name: "Dr. Rohit Das",
        specialty: "General Physician",
        bio: "Focused on preventive care and chronic disease management.",
        experience: "8 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=rohit",
      },
      // Sunrise Clinic — h2
      {
        hospitalId: h2.id,
        name: "Dr. Nisha Patel",
        specialty: "Dermatologist",
        bio: "Specializes in acne, psoriasis, and cosmetic procedures.",
        experience: "12 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=nisha",
      },
      {
        hospitalId: h2.id,
        name: "Dr. Vikram Singh",
        specialty: "Pediatrician",
        bio: "Dedicated to child health from newborns to adolescents.",
        experience: "9 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=vikram",
      },
      // Apollo Metro — h3
      {
        hospitalId: h3.id,
        name: "Dr. Sneha Kapoor",
        specialty: "Neurologist",
        bio: "Specialist in headache disorders and stroke rehabilitation.",
        experience: "14 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=sneha",
      },
      {
        hospitalId: h3.id,
        name: "Dr. Arun Kumar",
        specialty: "Orthopedic Surgeon",
        bio: "Joint replacement and sports injury specialist.",
        experience: "18 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=arun",
      },
      {
        hospitalId: h3.id,
        name: "Dr. Meera Iyer",
        specialty: "Gynecologist",
        bio: "Women's health, prenatal care, and minimally invasive surgery.",
        experience: "11 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=meera",
      },
      // Fortis Care — h4
      {
        hospitalId: h4.id,
        name: "Dr. Suresh Rao",
        specialty: "Endocrinologist",
        bio: "Diabetes, thyroid disorders, and hormonal health.",
        experience: "16 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=suresh",
      },
      {
        hospitalId: h4.id,
        name: "Dr. Ananya Reddy",
        specialty: "Pulmonologist",
        bio: "Asthma, COPD, and sleep disorders.",
        experience: "13 years",
        imageUrl: "https://api.dicebear.com/7.x/personas/svg?seed=ananya",
      },
    ])
    .returning();

  console.log("✅ Doctors seeded:", doctorRows.length);

  // ── Appointment Slots (7 days × 6 times per doctor) ───────────────────────
  const dates = nextNDates(7);
  const slotValues = doctorRows.flatMap((doc) =>
    dates.flatMap((date) =>
      TIMES.map((time) => ({
        doctorId: doc.id,
        date,
        time,
        status: "available" as const,
      }))
    )
  );

  await db.insert(schema.appointmentSlots).values(slotValues);
  console.log(`✅ Appointment slots seeded: ${slotValues.length}`);

  console.log("🎉 Seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
