import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  date,
  pgEnum,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const roleEnum = pgEnum("role", ["patient", "donor", "doctor"]);
export const slotStatusEnum = pgEnum("slot_status", ["available", "booked"]);
export const donationTypeEnum = pgEnum("donation_type", ["blood", "organ"]);
export const donationFlowEnum = pgEnum("donation_flow", ["seek", "donate"]);
export const donationStatusEnum = pgEnum("donation_status", [
  "pending",
  "matched",
  "fulfilled",
]);

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: roleEnum("role").default("patient").notNull(),
  bloodGroup: text("blood_group"),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Hospitals ────────────────────────────────────────────────────────────────

export const hospitals = pgTable("hospitals", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  placeId: text("place_id"),
  phone: text("phone"),
  imageUrl: text("image_url"),
});

// ─── Doctors ─────────────────────────────────────────────────────────────────

export const doctors = pgTable("doctors", {
  id: uuid("id").primaryKey().defaultRandom(),
  hospitalId: uuid("hospital_id")
    .notNull()
    .references(() => hospitals.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  specialty: text("specialty").notNull(),
  imageUrl: text("image_url"),
  bio: text("bio"),
  experience: text("experience"),
});

// ─── Appointment Slots ────────────────────────────────────────────────────────

export const appointmentSlots = pgTable("appointment_slots", {
  id: uuid("id").primaryKey().defaultRandom(),
  doctorId: uuid("doctor_id")
    .notNull()
    .references(() => doctors.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  time: text("time").notNull(),
  status: slotStatusEnum("status").default("available").notNull(),
  bookedBy: uuid("booked_by").references(() => users.id, {
    onDelete: "set null",
  }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Donations ────────────────────────────────────────────────────────────────

export const donations = pgTable("donations", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestedBy: uuid("requested_by")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  isBehalf: boolean("is_behalf").default(false).notNull(),
  // Beneficiary fields (populated when isBehalf = true)
  beneficiaryName: text("beneficiary_name"),
  beneficiaryBloodGroup: text("beneficiary_blood_group"),
  beneficiaryRelation: text("beneficiary_relation"),
  beneficiaryHospital: text("beneficiary_hospital"),
  // Common fields
  type: donationTypeEnum("type").notNull(),
  flow: donationFlowEnum("flow").notNull(),
  status: donationStatusEnum("status").default("pending").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Hospital = typeof hospitals.$inferSelect;
export type Doctor = typeof doctors.$inferSelect;
export type AppointmentSlot = typeof appointmentSlots.$inferSelect;
export type Donation = typeof donations.$inferSelect;
export type NewDonation = typeof donations.$inferInsert;
