"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function UsersRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/admin/data-kehadiran?tab=users");
  }, [router]);

  return (
    <div className="p-12 text-center text-xs text-m3-onSurfaceVariant space-y-3">
      <Loader2 className="w-6 h-6 animate-spin mx-auto text-m3-primary" />
      <p>Mengalihkan ke Pusat Manajemen Pengguna &amp; Kehadiran...</p>
    </div>
  );
}
