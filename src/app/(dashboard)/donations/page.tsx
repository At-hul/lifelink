"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Droplets, Heart, User, Users, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const RELATIONS = ["Parent", "Sibling", "Spouse", "Child", "Friend", "Other"];

type Donation = {
  id: string;
  type: string;
  flow: string;
  status: string;
  isBehalf: boolean;
  beneficiaryName: string | null;
  beneficiaryBloodGroup: string | null;
  beneficiaryRelation: string | null;
  beneficiaryHospital: string | null;
  notes: string | null;
  createdAt: string;
};

export default function DonationsPage() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [flow, setFlow] = useState<"seek" | "donate">("donate");
  const [type, setType] = useState<"blood" | "organ">("blood");
  const [isBehalf, setIsBehalf] = useState(false);
  const [bloodGroup, setBloodGroup] = useState("");
  const [relation, setRelation] = useState("");

  useEffect(() => {
    fetch("/api/donations")
      .then((r) => r.json())
      .then((d) => setDonations(d.donations ?? []))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const form = new FormData(e.currentTarget);

    const body = {
      flow,
      type,
      isBehalf,
      notes: form.get("notes"),
      ...(isBehalf && {
        beneficiaryName: form.get("beneficiaryName"),
        beneficiaryBloodGroup: bloodGroup,
        beneficiaryRelation: relation,
        beneficiaryHospital: form.get("beneficiaryHospital"),
      }),
    };

    try {
      const res = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to submit.");
      } else {
        toast.success("Request submitted successfully!");
        setDonations((prev) => [data.donation, ...prev]);
        setOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const statusColor: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    matched: "bg-blue-100 text-blue-700",
    fulfilled: "bg-green-100 text-green-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Donations</h1>
          <p className="text-slate-500 mt-1">Seek or donate blood &amp; organs</p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> New Request
        </Button>
      </div>

      {/* History */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : donations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-slate-400">
            <Droplets className="w-14 h-14 mb-4 opacity-30" />
            <p className="text-lg font-medium">No donation requests yet</p>
            <Button className="mt-6" onClick={() => setOpen(true)}>Make a Request</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {donations.map((d) => (
            <Card key={d.id}>
              <CardContent className="pt-5 pb-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${d.type === "blood" ? "bg-red-50" : "bg-pink-50"}`}>
                      {d.type === "blood" ? (
                        <Droplets className="w-5 h-5 text-red-500" />
                      ) : (
                        <Heart className="w-5 h-5 text-pink-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800 capitalize">
                        {d.flow} {d.type}
                        {d.isBehalf && (
                          <span className="ml-2 text-xs text-slate-500">
                            (for {d.beneficiaryName})
                          </span>
                        )}
                      </p>
                      {d.isBehalf && (
                        <div className="mt-2 bg-slate-50 rounded-lg p-3 text-sm space-y-1">
                          <p className="text-slate-600">
                            <span className="font-medium">Beneficiary:</span> {d.beneficiaryName}
                          </p>
                          {d.beneficiaryBloodGroup && (
                            <p className="text-slate-600">
                              <span className="font-medium">Blood Group:</span> {d.beneficiaryBloodGroup}
                            </p>
                          )}
                          {d.beneficiaryRelation && (
                            <p className="text-slate-600">
                              <span className="font-medium">Relation:</span> {d.beneficiaryRelation}
                            </p>
                          )}
                          {d.beneficiaryHospital && (
                            <p className="text-slate-600">
                              <span className="font-medium">Hospital:</span> {d.beneficiaryHospital}
                            </p>
                          )}
                        </div>
                      )}
                      {d.notes && <p className="text-sm text-slate-500 mt-2">{d.notes}</p>}
                    </div>
                  </div>
                  <Badge className={statusColor[d.status] ?? "bg-slate-100 text-slate-700"}>
                    {d.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New Request Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Donation Request</DialogTitle>
          </DialogHeader>

          {/* Seek / Donate toggle */}
          <div className="grid grid-cols-2 gap-3 mb-2">
            <button
              type="button"
              onClick={() => setFlow("donate")}
              className={`p-4 rounded-xl border-2 text-center transition-colors ${
                flow === "donate" ? "border-blue-500 bg-blue-50" : "border-slate-200"
              }`}
            >
              <Droplets className={`w-6 h-6 mx-auto mb-1 ${flow === "donate" ? "text-blue-600" : "text-slate-400"}`} />
              <p className="font-medium text-sm">I want to Donate</p>
            </button>
            <button
              type="button"
              onClick={() => setFlow("seek")}
              className={`p-4 rounded-xl border-2 text-center transition-colors ${
                flow === "seek" ? "border-red-500 bg-red-50" : "border-slate-200"
              }`}
            >
              <Heart className={`w-6 h-6 mx-auto mb-1 ${flow === "seek" ? "text-red-500" : "text-slate-400"}`} />
              <p className="font-medium text-sm">I need to Seek</p>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type */}
            <div className="space-y-2">
              <Label>Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["blood", "organ"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`py-2 px-4 rounded-lg border text-sm font-medium transition-colors capitalize ${
                      type === t ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* For myself or someone else */}
            <div className="space-y-2">
              <Label>Who is this for?</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsBehalf(false)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors ${
                    !isBehalf ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200"
                  }`}
                >
                  <User className="w-4 h-4" /> Myself
                </button>
                <button
                  type="button"
                  onClick={() => setIsBehalf(true)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors ${
                    isBehalf ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200"
                  }`}
                >
                  <Users className="w-4 h-4" /> Someone Else
                </button>
              </div>
            </div>

            {/* Beneficiary fields */}
            {isBehalf && (
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50">
                <p className="text-sm font-semibold text-slate-700">Beneficiary Details</p>
                <div className="space-y-2">
                  <Label htmlFor="beneficiaryName">Full Name</Label>
                  <Input id="beneficiaryName" name="beneficiaryName" placeholder="Patient's name" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Blood Group</Label>
                    <Select value={bloodGroup} onValueChange={setBloodGroup}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {BLOOD_GROUPS.map((bg) => (
                          <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Relation</Label>
                    <Select value={relation} onValueChange={setRelation}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {RELATIONS.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="beneficiaryHospital">Hospital Location</Label>
                  <Input id="beneficiaryHospital" name="beneficiaryHospital" placeholder="Hospital name or city" />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea id="notes" name="notes" placeholder="Any additional information..." rows={2} />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Submit Request
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
