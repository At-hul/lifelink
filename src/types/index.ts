export type UserRole = "patient" | "donor" | "doctor";

export type DoctorWithHospital = {
  id: string;
  name: string;
  specialty: string;
  imageUrl: string | null;
  bio: string | null;
  experience: string | null;
  hospitalId: string;
  hospitalName: string;
  hospitalCity: string;
};

export type SlotWithDoctor = {
  id: string;
  date: string;
  time: string;
  status: "available" | "booked";
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospitalName: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

declare module "next-auth" {
  interface User {
    role?: string;
  }
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
    };
  }
}
