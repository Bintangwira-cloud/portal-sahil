"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { Wallet, CheckCircle, Clock, AlertCircle, BookOpen, PackageCheck } from "lucide-react";
import { Invoice, SystemSettings } from "@/types";
import { useRouter } from "next/navigation";

export default function SiswaKeuangan() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  useEffect(() => {
    if (!user) return;
    const db = getDb();
    if (!db) return;

    let cancelled = false;
    getDoc(doc(db, "settings", "keuangan"))
      .then((docSnap) => {
        if (cancelled) return;
        if (docSnap.exists()) {
          setSettings(docSnap.data() as SystemSettings);
        } else {
          setSettings({ keuanganEnabled: false, betaTesters: [] });
        }
      })
      .catch(() => {
        if (!cancelled) setSettings({ keuanganEnabled: false, betaTesters: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (settings && user) {
      const hasAccess = settings.keuanganEnabled || (settings.betaTesters && (settings.betaTesters.includes(user.email || "") || settings.betaTesters.includes(user.id || "")));
      
      if (!hasAccess) {
        router.push("/dashboard");
        return;
      }

      fetchInvoices();
    }
  }, [settings, user, router]);

  const fetchInvoices = async () => {
    const db = getDb();
    if (!db || !user) return;
    setLoading(true);
    try {
      // Single-field query to avoid Firestore composite index errors
      const snap = await getDocs(query(collection(db, "invoices"), where("studentId", "==", user.id)));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));
      data.sort((a, b) => ((b as any).timestamp || 0) - ((a as any).timestamp || 0));
      setInvoices(data);
    } catch(e) {
      console.error(e);
    }
    setLoading(false);
  };

  if (!user || (user.role !== "siswa" && user.role !== "wali_murid")) return null;

  if (loading) return <div className="p-8 text-center text-slate-500 dark:text-slate-400">Memuat data tagihan...</div>;

  // Filter out internal estimation drafts if hideBookBillingFromStudents is enabled
  const visibleInvoices = invoices.filter(i => {
    if (settings?.hideBookBillingFromStudents && i.status === "Estimasi" && i.type === "Buku") {
      return false; // hide draft internal book estimations from students
    }
    return true;
  });

  const activeInvoices = visibleInvoices.filter(i => i.status === "Aktif");
  const estimatedInvoices = visibleInvoices.filter(i => i.status === "Estimasi");
  const paidInvoices = visibleInvoices.filter(i => i.status === "Lunas");

  const totalUnpaid = activeInvoices.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      {/* Header Banner */}
      <div className="bg-mti-navy rounded-2xl p-6 md:p-8 text-white shadow-m3-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Wallet className="w-7 h-7 text-white/80" />
              <h1 className="text-2xl font-bold tracking-tight">Info Tagihan &amp; SPP</h1>
            </div>
            <p className="text-white/80 max-w-lg text-xs sm:text-sm font-medium">
              Tagihan SPP, kitab/buku, dan riwayat pembayaran santri.
            </p>
          </div>

          <div className="bg-white/10 border border-white/20 p-4 rounded-xl w-fit shrink-0">
            <div className="text-white/80 text-xs font-semibold mb-0.5">Total Tagihan Aktif</div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums">Rp {totalUnpaid.toLocaleString("id-ID")}</div>
          </div>
        </div>
      </div>

      {!settings?.keuanganEnabled && (
        <div className="bg-m3-tertiaryContainer border border-m3-outline text-m3-onTertiaryContainer p-4 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-sm">Mode Uji Coba (Beta)</span>
            <span className="text-xs">Halaman ini hanya terlihat oleh Anda sebagai akun penguji internal.</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Tagihan Aktif */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-m3-onSurface flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-m3-tertiary" /> Tagihan Aktif (Perlu Dilunasi)
          </h3>
          {activeInvoices.length === 0 ? (
            <div className="p-6 bg-m3-surface rounded-2xl border border-dashed border-m3-outline text-center text-m3-onSurfaceVariant text-sm">
              Alhamdulillah, tidak ada tagihan aktif yang perlu dibayar.
            </div>
          ) : (
            activeInvoices.map(inv => (
              <div key={inv.id} className="p-5 bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-m3-tertiary"></div>
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    inv.type === 'Buku' ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer' : 'bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline'
                  }`}>
                    {inv.type}
                  </span>
                  <span className="text-xs font-semibold text-m3-onTertiaryContainer bg-m3-tertiaryContainer px-2 py-0.5 rounded flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Belum Lunas
                  </span>
                </div>
                <h4 className="font-bold text-m3-onSurface text-base mb-1">{inv.itemName}</h4>
                <div className="text-m3-tertiary font-bold tabular-nums text-lg">
                  Rp {inv.amount.toLocaleString("id-ID")}
                </div>
                {inv.type === "Buku" && (
                  <div className="mt-2 text-xs font-semibold text-m3-onSurfaceVariant flex items-center gap-1 bg-m3-surfaceLow p-2 rounded-lg border border-m3-outline">
                    <PackageCheck className="w-4 h-4 text-m3-secondary" />
                    Status Fisik Buku: {inv.distributionStatus === 'sudah_diterima' ? 'Sudah Diterima' : 'Sedang Dipersiapkan'}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Proyeksi Tagihan Mendatang */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-m3-onSurface flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-m3-primary" /> Perkiraan Kebutuhan Mendatang
          </h3>
          <p className="text-xs text-m3-onSurfaceVariant">Estimasi kitab atau keperluan lain untuk modul pembelajaran mendatang.</p>
          {estimatedInvoices.length === 0 ? (
            <div className="p-6 bg-m3-surface rounded-2xl border border-dashed border-m3-outline text-center text-m3-onSurfaceVariant text-sm">
              Belum ada estimasi kebutuhan baru.
            </div>
          ) : (
            estimatedInvoices.map(inv => (
              <div key={inv.id} className="p-4 bg-m3-surfaceLow rounded-2xl border border-m3-outline relative overflow-hidden">
                <div className="flex justify-between items-start mb-1">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    inv.type === 'Buku' ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer' : 'bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline'
                  }`}>
                    {inv.type}
                  </span>
                  <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Estimasi</span>
                </div>
                <h4 className="font-bold text-m3-onSurface text-sm">{inv.itemName}</h4>
                <div className="text-m3-onSurface font-bold tabular-nums text-sm mt-1">
                  Rp {inv.amount.toLocaleString("id-ID")}
                </div>
              </div>
            ))
          )}
        </div>

      </div>

      {/* Riwayat Lunas */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-m3-onSurface flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-m3-secondary" /> Riwayat Pembayaran Lunas
        </h3>
        <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[500px]">
              <thead className="bg-m3-surfaceLow border-b border-m3-outline text-m3-onSurfaceVariant">
                <tr>
                  <th className="px-5 py-3.5 text-xs font-semibold">Item Pembayaran</th>
                  <th className="px-5 py-3.5 text-xs font-semibold">Jenis</th>
                  <th className="px-5 py-3.5 text-xs font-semibold">Nominal</th>
                  <th className="px-5 py-3.5 text-xs font-semibold">Tgl &amp; Metode Bayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-m3-outline">
                {paidInvoices.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-8 text-m3-onSurfaceVariant">Belum ada riwayat pembayaran lunas.</td></tr>
                ) : (
                  paidInvoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-m3-surfaceLow transition">
                      <td className="px-5 py-4 font-semibold text-m3-onSurface">{inv.itemName}</td>
                      <td className="px-5 py-4">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          inv.type === 'Buku' ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer' : 'bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline'
                        }`}>
                          {inv.type}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-bold tabular-nums text-m3-secondary">Rp {inv.amount.toLocaleString("id-ID")}</td>
                      <td className="px-5 py-4 text-xs text-m3-onSurfaceVariant tabular-nums">
                        <div>{inv.paidDate ? new Date(inv.paidDate).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' }) : "-"}</div>
                        {inv.paymentMethod && (
                          <span className="font-semibold text-m3-onSecondaryContainer text-[11px] bg-m3-secondaryContainer px-1.5 py-0.5 rounded mt-1 inline-block">
                            {inv.paymentMethod === 'transfer' ? 'Transfer Bank' : 'Tunai (Cash)'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
}
