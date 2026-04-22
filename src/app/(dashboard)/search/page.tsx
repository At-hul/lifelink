"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Search, MapPin, Stethoscope, Clock, Loader2, CalendarCheck, Star, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

type DbHospital = {
  id: string;
  name: string;
  city: string;
  address: string | null;
  phone: string | null;
  source: "db";
};

type PlacesHospital = {
  placeId: string;
  name: string;
  address: string;
  city: string;
  phone?: string;
  rating?: number;
  photoUrl?: string;
  source: "google";
};

type Hospital = DbHospital | PlacesHospital;

type Doctor = {
  id: string;
  name: string;
  specialty: string;
  bio: string | null;
  experience: string | null;
  hospitalName: string;
  hospitalCity: string;
};

type Slot = { id: string; date: string; time: string; status: string };

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [dbHospitals, setDbHospitals] = useState<DbHospital[]>([]);
  const [placesHospitals, setPlacesHospitals] = useState<PlacesHospital[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);

  async function searchHospitals() {
    if (!query.trim()) return;
    setSearching(true);
    setSelectedHospital(null);
    setDoctors([]);
    setSelectedDoctor(null);
    setSlots([]);
    try {
      const res = await fetch(`/api/hospitals?city=${encodeURIComponent(query)}`);
      const data = await res.json();
      setDbHospitals(data.hospitals ?? []);
      setPlacesHospitals(data.placesHospitals ?? []);
      const total = (data.hospitals?.length ?? 0) + (data.placesHospitals?.length ?? 0);
      if (total === 0) toast.info("No hospitals found for that city.");
    } finally {
      setSearching(false);
    }
  }

  async function selectHospital(h: Hospital) {
    setSelectedHospital(h);
    setSelectedDoctor(null);
    setSlots([]);
    setLoadingDoctors(true);
    try {
      if (h.source === "db") {
        const res = await fetch(`/api/doctors?hospitalId=${(h as DbHospital).id}`);
        const data = await res.json();
        setDoctors(data.doctors);
      } else {
        // Google Places hospital — show doctors from all seeded hospitals as fallback
        const res = await fetch("/api/doctors");
        const data = await res.json();
        setDoctors(data.doctors.slice(0, 5));
        toast.info("Showing available doctors from our network for this area.");
      }
    } finally {
      setLoadingDoctors(false);
    }
  }

  async function selectDoctor(d: Doctor) {
    setSelectedDoctor(d);
    setLoadingSlots(true);
    setSlots([]);
    try {
      const res = await fetch(`/api/appointments?doctorId=${d.id}`);
      const data = await res.json();
      setSlots(data.slots);
    } finally {
      setLoadingSlots(false);
    }
  }

  async function bookSlot(slotId: string) {
    setBookingId(slotId);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Booking failed.");
      } else {
        toast.success(`Appointment confirmed with ${selectedDoctor?.name}!`);
        setSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, status: "booked" } : s)));
      }
    } finally {
      setBookingId(null);
    }
  }

  const allHospitals: Hospital[] = [...dbHospitals, ...placesHospitals];
  const hasResults = allHospitals.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Find Doctors</h1>
        <p className="text-slate-500 mt-1">Search hospitals by city, pick a doctor, and book a slot.</p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search by city (e.g. Mumbai, Delhi, Bangalore)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchHospitals()}
          />
        </div>
        <Button onClick={searchHospitals} disabled={searching}>
          {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span className="ml-2 hidden sm:inline">Search</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hospital List */}
        {hasResults && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">
              Hospitals ({allHospitals.length})
            </h2>

            {/* DB Hospitals */}
            {dbHospitals.map((h) => (
              <HospitalCard
                key={h.id}
                name={h.name}
                address={h.address ?? h.city}
                phone={h.phone}
                selected={selectedHospital?.source === "db" && (selectedHospital as DbHospital).id === h.id}
                badge="In Network"
                badgeColor="bg-green-100 text-green-700"
                onClick={() => selectHospital(h)}
              />
            ))}

            {/* Google Places Hospitals */}
            {placesHospitals.length > 0 && (
              <>
                {dbHospitals.length > 0 && (
                  <p className="text-xs text-slate-400 font-medium pt-1">Also nearby (via Google)</p>
                )}
                {placesHospitals.map((h) => (
                  <HospitalCard
                    key={h.placeId}
                    name={h.name}
                    address={h.address}
                    phone={h.phone}
                    rating={h.rating}
                    photoUrl={h.photoUrl}
                    selected={selectedHospital?.source === "google" && (selectedHospital as PlacesHospital).placeId === h.placeId}
                    badge="Google Maps"
                    badgeColor="bg-blue-100 text-blue-700"
                    onClick={() => selectHospital(h)}
                  />
                ))}
              </>
            )}
          </div>
        )}

        {/* Doctors */}
        {selectedHospital && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">
              Doctors — {selectedHospital.name}
            </h2>
            {loadingDoctors ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : doctors.length === 0 ? (
              <p className="text-slate-500 text-sm">No doctors registered at this hospital.</p>
            ) : (
              doctors.map((d) => (
                <Card
                  key={d.id}
                  className={`cursor-pointer hover:shadow-md transition-shadow ${
                    selectedDoctor?.id === d.id ? "ring-2 ring-blue-500" : ""
                  }`}
                  onClick={() => selectDoctor(d)}
                >
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <Stethoscope className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-800">{d.name}</p>
                        <Badge variant="secondary" className="text-xs mt-1">{d.specialty}</Badge>
                        {d.experience && (
                          <p className="text-xs text-slate-500 mt-1">{d.experience} experience</p>
                        )}
                        {d.bio && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{d.bio}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Slots */}
        {selectedDoctor && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">
              Available Slots — {selectedDoctor.name}
            </h2>
            {loadingSlots ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : slots.length === 0 ? (
              <p className="text-slate-500 text-sm">No available slots in the next 7 days.</p>
            ) : (
              (() => {
                const byDate = slots.reduce<Record<string, Slot[]>>((acc, s) => {
                  acc[s.date] = acc[s.date] ?? [];
                  acc[s.date].push(s);
                  return acc;
                }, {});
                return Object.entries(byDate).map(([date, dateSlots]) => (
                  <div key={date}>
                    <p className="text-xs font-semibold text-slate-500 mb-2">{formatDate(date)}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {dateSlots.map((slot) => (
                        <Button
                          key={slot.id}
                          variant={slot.status === "booked" ? "secondary" : "outline"}
                          size="sm"
                          disabled={slot.status === "booked" || bookingId === slot.id}
                          onClick={() => bookSlot(slot.id)}
                          className="gap-1 text-xs"
                        >
                          {bookingId === slot.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : slot.status === "booked" ? (
                            <CalendarCheck className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {slot.time}
                        </Button>
                      ))}
                    </div>
                    <Separator className="mt-3" />
                  </div>
                ));
              })()
            )}
          </div>
        )}
      </div>

      {/* Empty state */}
      {!hasResults && !searching && (
        <div className="text-center py-16 text-slate-400">
          <Search className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg">Search for a city to get started</p>
          <p className="text-sm mt-1">Try &ldquo;Mumbai&rdquo;, &ldquo;Delhi&rdquo;, or &ldquo;Bangalore&rdquo;</p>
        </div>
      )}
    </div>
  );
}

// ── Sub-component ──────────────────────────────────────────────────────────────

function HospitalCard({
  name, address, phone, rating, photoUrl, selected, badge, badgeColor, onClick,
}: {
  name: string;
  address: string;
  phone?: string | null;
  rating?: number;
  photoUrl?: string;
  selected: boolean;
  badge: string;
  badgeColor: string;
  onClick: () => void;
}) {
  return (
    <Card
      className={`cursor-pointer hover:shadow-md transition-shadow overflow-hidden ${
        selected ? "ring-2 ring-blue-500" : ""
      }`}
      onClick={onClick}
    >
      {photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt={name} className="w-full h-24 object-cover" />
      )}
      <CardContent className="pt-3 pb-3">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-slate-800 text-sm leading-snug">{name}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${badgeColor}`}>
            {badge}
          </span>
        </div>
        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
          <MapPin className="w-3 h-3 flex-shrink-0" />
          <span className="line-clamp-1">{address}</span>
        </p>
        <div className="flex items-center gap-3 mt-1">
          {phone && <p className="text-xs text-slate-400">{phone}</p>}
          {rating && (
            <p className="text-xs text-amber-600 flex items-center gap-0.5">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {rating.toFixed(1)}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
