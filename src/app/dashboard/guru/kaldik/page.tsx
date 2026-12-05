"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function GuruKaldikRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/guru/jadwal?tab=kaldik");
  }, [router]);

  return (
    <div className="p-12 text-center text-xs text-slate-400 space-y-3">
      <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" />
      <p>Mengalihkan ke Kalender Akademik Guru...</p>
    </div>
  );
}
