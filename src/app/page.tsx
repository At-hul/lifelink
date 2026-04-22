import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Heart, Calendar, Bot, Droplets, Shield, ArrowRight } from "lucide-react";

const features = [
  {
    icon: Calendar,
    title: "Book Appointments",
    desc: "Search hospitals and book slots with specialist doctors in seconds.",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    icon: Droplets,
    title: "Blood & Organ Donation",
    desc: "Seek or donate — even on behalf of a loved one.",
    color: "text-red-500",
    bg: "bg-red-50",
  },
  {
    icon: Bot,
    title: "AI Health Assistant",
    desc: "LifeLink AI guides you to the right specialist and answers health queries.",
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
  {
    icon: Shield,
    title: "Emergency Services",
    desc: "One-tap Code Red activation with instant emergency contact.",
    color: "text-orange-500",
    bg: "bg-orange-50",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-slate-800">LifeLink</span>
        </div>
        <div className="flex gap-3">
          <Link href="/login">
            <Button variant="ghost">Sign In</Button>
          </Link>
          <Link href="/register">
            <Button>Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
          Your complete healthcare companion
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight mb-6">
          Healthcare, <br />
          <span className="text-blue-600">Simplified.</span>
        </h1>
        <p className="text-xl text-slate-500 max-w-2xl mx-auto mb-10">
          Book doctor appointments, manage blood &amp; organ donations, and get
          AI-powered health guidance — all in one place.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/register">
            <Button size="lg" className="gap-2">
              Get Started <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              Sign In
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map(({ icon: Icon, title, desc, color, bg }) => (
          <div key={title} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center mb-4`}>
              <Icon className={`w-6 h-6 ${color}`} />
            </div>
            <h3 className="font-semibold text-slate-800 mb-2">{title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer className="text-center py-8 text-sm text-slate-400 border-t border-slate-200">
        © 2025 LifeLink — Healthcare Portal · College Project
      </footer>
    </main>
  );
}
