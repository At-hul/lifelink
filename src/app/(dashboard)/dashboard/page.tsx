import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointmentSlots, donations, doctors, hospitals } from "@/lib/db/schema";
import { eq, count } from "drizzle-orm";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Droplets, Bot, Search, ArrowRight, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [apptRows, donationRows] = await Promise.all([
    db
      .select({
        id: appointmentSlots.id,
        date: appointmentSlots.date,
        time: appointmentSlots.time,
        doctorName: doctors.name,
        specialty: doctors.specialty,
        hospitalName: hospitals.name,
      })
      .from(appointmentSlots)
      .innerJoin(doctors, eq(appointmentSlots.doctorId, doctors.id))
      .innerJoin(hospitals, eq(doctors.hospitalId, hospitals.id))
      .where(eq(appointmentSlots.bookedBy, userId))
      .limit(3),
    db
      .select({ value: count() })
      .from(donations)
      .where(eq(donations.requestedBy, userId)),
  ]);

  const donationCount = donationRows[0]?.value ?? 0;

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {session!.user.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-slate-500 mt-1">Here&apos;s your health summary</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{apptRows.length}</p>
              <p className="text-sm text-slate-500">Appointments</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
              <Droplets className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{donationCount}</p>
              <p className="text-sm text-slate-500">Donation Requests</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
              <Bot className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">AI</p>
              <p className="text-sm text-slate-500">Assistant Ready</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link href="/search">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center justify-between pt-6 pb-6">
                <div className="flex items-center gap-3">
                  <Search className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">Find a Doctor</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </CardContent>
            </Card>
          </Link>
          <Link href="/donations">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center justify-between pt-6 pb-6">
                <div className="flex items-center gap-3">
                  <Droplets className="w-5 h-5 text-red-500" />
                  <span className="font-medium">Blood / Organ</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </CardContent>
            </Card>
          </Link>
          <Link href="/chat">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center justify-between pt-6 pb-6">
                <div className="flex items-center gap-3">
                  <Bot className="w-5 h-5 text-purple-600" />
                  <span className="font-medium">Ask LifeLink AI</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>

      {/* Upcoming Appointments */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Your Appointments</h2>
          <Link href="/appointments">
            <Button variant="ghost" size="sm" className="gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
        {apptRows.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12 text-slate-500">
              <Calendar className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p>No appointments yet.</p>
              <Link href="/search">
                <Button className="mt-4" size="sm">Book an Appointment</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {apptRows.map((a) => (
              <Card key={a.id}>
                <CardContent className="flex items-center justify-between pt-4 pb-4">
                  <div>
                    <p className="font-medium text-slate-800">{a.doctorName}</p>
                    <p className="text-sm text-slate-500">{a.specialty} · {a.hospitalName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-700">{formatDate(a.date)}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 justify-end">
                      <Clock className="w-3 h-3" />{a.time}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
