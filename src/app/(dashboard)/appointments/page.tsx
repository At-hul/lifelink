"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Calendar, Clock, MapPin, Stethoscope, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

type Appointment = {
  id: string;
  date: string;
  time: string;
  notes: string | null;
  doctorName: string;
  specialty: string;
  hospitalName: string;
  hospitalCity: string;
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetch("/api/appointments?mine=true")
      .then((r) => r.json())
      .then((d) => setAppointments(d.appointments ?? []))
      .finally(() => setLoading(false));
  }, []);

  async function confirmCancel() {
    if (!cancelId) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/appointments/${cancelId}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Appointment cancelled.");
        setAppointments((prev) => prev.filter((a) => a.id !== cancelId));
      } else {
        const d = await res.json();
        toast.error(d.error ?? "Failed to cancel.");
      }
    } finally {
      setCancelling(false);
      setCancelId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Appointments</h1>
          <p className="text-slate-500 mt-1">All your booked appointments</p>
        </div>
        <Link href="/search">
          <Button>Book New</Button>
        </Link>
      </div>

      {appointments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-slate-400">
            <Calendar className="w-14 h-14 mb-4 opacity-30" />
            <p className="text-lg font-medium">No appointments yet</p>
            <p className="text-sm mt-1 mb-6">Find a doctor and book your first appointment</p>
            <Link href="/search">
              <Button>Find a Doctor</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {appointments.map((a) => (
            <Card key={a.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-5 pb-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                      <Stethoscope className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{a.doctorName}</p>
                      <Badge variant="secondary" className="text-xs mt-1">{a.specialty}</Badge>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mt-2">
                        <MapPin className="w-3.5 h-3.5" />
                        {a.hospitalName}, {a.hospitalCity}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-right">
                      <p className="font-semibold text-slate-800 flex items-center gap-1 justify-end">
                        <Calendar className="w-4 h-4 text-blue-600" />
                        {formatDate(a.date)}
                      </p>
                      <p className="text-sm text-slate-500 flex items-center gap-1 justify-end">
                        <Clock className="w-3.5 h-3.5" />
                        {a.time}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                        Confirmed
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                        onClick={() => setCancelId(a.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                {a.notes && (
                  <p className="mt-3 text-sm text-slate-500 bg-slate-50 rounded-lg px-4 py-2">
                    📝 {a.notes}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      <Dialog open={!!cancelId} onOpenChange={(o) => !o && setCancelId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Cancel Appointment?</DialogTitle>
            <DialogDescription>
              This will free the slot back up. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setCancelId(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={cancelling}
              onClick={confirmCancel}
            >
              {cancelling && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
