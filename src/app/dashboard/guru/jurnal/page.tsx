"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function JurnalRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/guru/akademik?tab=jurnal");
  }, [router]);

  return (
    <div className="p-12 text-center text-xs text-slate-400 space-y-3">
      <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" />
      <p>Mengalihkan ke halaman Aktivitas Akademik Terpadu...</p>
    </div>
  );
}
