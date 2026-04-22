import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Heart, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-6">
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center">
            <Heart className="w-10 h-10 text-blue-600" />
          </div>
        </div>
        <div>
          <h1 className="text-6xl font-black text-blue-600">404</h1>
          <h2 className="text-2xl font-bold text-slate-800 mt-2">Page not found</h2>
          <p className="text-slate-500 mt-2 max-w-sm mx-auto">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <Link href="/">
            <Button variant="outline" className="gap-2">
              <Home className="w-4 h-4" /> Go Home
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button className="gap-2">Go to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
