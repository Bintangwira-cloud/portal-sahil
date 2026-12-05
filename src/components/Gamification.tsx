"use client";

import { useState, useEffect } from "react";
import { Quote, Lightbulb, CheckCircle2, TreeDeciduous, Calendar, X } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, query, limit } from "firebase/firestore";
import Link from "next/link";

export function MutiaraHikmah({ role }: { role: string }) {
  const [show, setShow] = useState(true);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(Math.floor(Math.random() * 4));
  }, []);

  if (!show) return null;

  const mutiaras = [
    { ar: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ", id: "Barangsiapa menempuh suatu jalan untuk menuntut ilmu, maka Allah akan mudahkan baginya jalan menuju surga." },
    { ar: "يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنْكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ", id: "Allah akan meninggikan orang-orang yang beriman di antaramu dan orang-orang yang diberi ilmu pengetahuan beberapa derajat." },
    { ar: "طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ", id: "Menuntut ilmu itu wajib atas setiap muslim." },
    { ar: "وَقُلْ رَبِّ زِدْنِي عِلْمًا", id: "Dan katakanlah: Ya Tuhanku, tambahkanlah kepadaku ilmu pengetahuan." }
  ];

  const secrets: Record<string, string> = {
    siswa: "Di menu Rapot, Anda dapat memeriksa arsip nilai dari semester sebelumnya.",
    guru: "Di menu Riwayat, Ustadz dapat melihat akumulasi absensi dan jurnal KBM.",
    admin: "Tersedia pengaturan global di beranda untuk mematikan notifikasi harian saat masa libur."
  };

  const randomMutiara = mutiaras[idx] || mutiaras[0];

  return (
    <div className="bg-mti-navy dark:bg-[#111C24] rounded-2xl p-6 text-white border border-m3-outline mb-6 relative">
      <button
        type="button"
        onClick={() => setShow(false)}
        aria-label="Tutup nasihat harian"
        className="w-8 h-8 flex items-center justify-center absolute top-3 right-3 text-[#D8EAF2] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" strokeWidth={1.5} />
      </button>

      <div className="flex items-start gap-4 mb-4 pr-8">
        <div className="bg-white/10 p-2 rounded-lg shrink-0">
          <Quote className="w-5 h-5 text-[#ECC254]" strokeWidth={1.5} />
        </div>
        <div>
          <h3 className="font-semibold text-base mb-2 text-white">Nasihat harian</h3>
          <p className="text-[#FFE088] font-medium text-xl mb-1.5 text-right font-arabic leading-[1.8]" dir="rtl">
            {randomMutiara.ar}
          </p>
          <p className="text-[#D8EAF2] leading-relaxed text-sm">{randomMutiara.id}</p>
        </div>
      </div>

      {secrets[role] && (
        <div className="mt-4 pt-3 border-t border-white/15 flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#ECC254] shrink-0 mt-0.5" strokeWidth={1.5} />
          <p className="text-xs text-[#D8EAF2]">{secrets[role]}</p>
        </div>
      )}
    </div>
  );
}

export function PohonIstiqomah({ score }: { score: number }) {
  const isStrong = score >= 50;
  const message = isStrong
    ? "Kehadiran dan keteraturan belajar terjaga dengan baik."
    : "Tingkatkan kembali kehadiran dan penyelesaian tugas.";

  return (
    <div className="bg-m3-surface p-5 rounded-xl shadow-m3-1 border border-m3-outline flex items-center gap-4">
      <div className={`h-14 w-14 rounded-xl flex items-center justify-center shrink-0 ${isStrong ? "bg-m3-secondaryContainer text-m3-secondary" : "bg-m3-tertiaryContainer text-m3-tertiary"}`}>
        {isStrong ? <TreeDeciduous className="w-7 h-7" strokeWidth={1.5} /> : <Calendar className="w-7 h-7" strokeWidth={1.5} />}
      </div>
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-base font-semibold text-m3-onSurface">Indeks keistiqomahan</h3>
          <span className={`px-2 py-0.5 rounded text-xs font-medium tabular-nums ${isStrong ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer" : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"}`}>{score}%</span>
        </div>
        <p className="text-xs text-m3-onSurfaceVariant">{message}</p>
      </div>
    </div>
  );
}

export function WisamBadge({ title, description, icon: Icon, colorClass }: any) {
  return (
    <div className="bg-m3-surface border border-m3-outline shadow-m3-1 p-4 rounded-xl flex items-center gap-3">
      <div className={`p-2.5 rounded-lg ${colorClass}`}>
        <Icon className="w-5 h-5" strokeWidth={1.5} />
      </div>
      <div>
        <h4 className="font-medium text-m3-onSurface text-sm">{title}</h4>
        <p className="text-xs text-m3-onSurfaceVariant">{description}</p>
      </div>
    </div>
  );
}

export function AdminMisi() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const db = getDb();
        if (!db) return;

        const newTasks = [
          { id: "absen", text: "Periksa rekap absensi siswa (Prioritas 1)", done: false, href: "/dashboard/admin/data-kehadiran?tab=siswa" },
          { id: "jurnal", text: "Pantau jurnal harian Ustadz (Prioritas 2)", done: false, href: "/dashboard/admin/arsip-pembelajaran?tab=jurnal" },
        ];

        const invSnap = await getDocs(query(collection(db, "inventory"), limit(20)));
        if (invSnap.docs.length < 15) {
          newTasks.push({ id: "inv", text: `Lengkapi stok opname (${invSnap.docs.length}/15 item)`, done: false, href: "/dashboard/admin/keuangan?tab=sarpras" });
        } else {
          newTasks.push({ id: "inv", text: "Data stok opname tercukupi", done: true, href: "/dashboard/admin/keuangan?tab=sarpras" });
        }

        const kalSnap = await getDocs(query(collection(db, "kalender_akademik"), limit(15)));
        if (kalSnap.docs.length < 10) {
          newTasks.push({ id: "kal", text: "Perbarui kalender akademik", done: false, href: "/dashboard/admin/kaldik" });
        } else {
          newTasks.push({ id: "kal", text: "Kalender akademik telah terisi", done: true, href: "/dashboard/admin/kaldik" });
        }

        setTasks(newTasks);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const toggle = (id: string) => setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const allDone = tasks.every(t => t.done);

  return (
    <div className="bg-m3-surface p-5 rounded-xl shadow-m3-1 border border-m3-outline flex flex-col h-full">
      <h3 className="font-semibold text-m3-onSurface mb-4 flex items-center gap-2 text-sm">
        <CheckCircle2 className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
        <span>Daftar tugas admin pekan ini</span>
      </h3>

      {loading ? (
        <div className="text-m3-onSurfaceVariant text-xs">Menghitung daftar tugas...</div>
      ) : (
        <div className="space-y-2 flex-1">
          {tasks.map(t => (
            <div key={t.id} className="flex items-center gap-3 p-2 hover:bg-m3-surfaceLow rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggle(t.id)}
                className="w-4 h-4 rounded border-m3-outline text-m3-primary cursor-pointer"
              />
              <div className="flex-1 flex justify-between items-center gap-2">
                <span className={`text-xs ${t.done ? "text-m3-onSurfaceVariant line-through" : "text-m3-onSurface"}`}>
                  {t.text}
                </span>
                {!t.done && (
                  <Link href={t.href} className="text-xs text-m3-primary font-medium hover:underline shrink-0">
                    Buka
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {allDone && (
        <div className="mt-4 p-3 bg-m3-secondaryContainer rounded-xl text-center">
          <p className="text-xs font-medium text-m3-onSecondaryContainer">Seluruh agenda pekan ini telah diperiksa.</p>
        </div>
      )}
    </div>
  );
}

export function GuruMisi() {
  const [tasks, setTasks] = useState([
    { id: "jurnal", text: "Isi jurnal capaian hari ini", done: false, href: "/dashboard/guru/akademik?tab=jurnal" },
    { id: "tugas", text: "Periksa tugas siswa yang masuk", done: false, href: "/dashboard/guru/akademik?tab=tugas" },
  ]);

  const toggle = (id: string) => setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const allDone = tasks.every(t => t.done);

  return (
    <div className="bg-m3-surface p-5 rounded-xl shadow-m3-1 border border-m3-outline flex flex-col h-full">
      <h3 className="font-semibold text-m3-onSurface mb-4 flex items-center gap-2 text-sm">
        <CheckCircle2 className="w-4 h-4 text-m3-secondary" strokeWidth={1.5} />
        <span>Daftar tugas harian Ustadz</span>
      </h3>
      <div className="space-y-2 flex-1">
        {tasks.map(t => (
          <div key={t.id} className="flex items-center gap-3 p-2 hover:bg-m3-surfaceLow rounded-lg transition-colors">
            <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} className="w-4 h-4 rounded text-m3-secondary cursor-pointer" />
            <div className="flex-1 flex justify-between items-center gap-2">
              <span className={`text-xs ${t.done ? "text-m3-onSurfaceVariant line-through" : "text-m3-onSurface"}`}>{t.text}</span>
              {!t.done && <Link href={t.href} className="text-xs text-m3-primary font-medium hover:underline">Buka</Link>}
            </div>
          </div>
        ))}
      </div>
      {allDone && (
        <div className="mt-4 p-3 bg-m3-secondaryContainer rounded-xl text-center">
          <p className="text-xs font-medium text-m3-onSecondaryContainer">Tugas harian selesai, jazakumullahu khairan.</p>
        </div>
      )}
    </div>
  );
}

export function SiswaMisi() {
  const [tasks, setTasks] = useState([
    { id: "absen", text: "Isi presensi kehadiran hari ini", done: false, href: "/dashboard/siswa/absen" },
    { id: "tugas", text: "Kerjakan tugas aktif (TAP)", done: false, href: "/dashboard/siswa/tugas" },
  ]);

  const toggle = (id: string) => setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const allDone = tasks.every(t => t.done);

  return (
    <div className="bg-m3-surface p-5 rounded-xl shadow-m3-1 border border-m3-outline flex flex-col h-full">
      <h3 className="font-semibold text-m3-onSurface mb-4 flex items-center gap-2 text-sm">
        <CheckCircle2 className="w-4 h-4 text-m3-tertiary" strokeWidth={1.5} />
        <span>Agenda belajar hari ini</span>
      </h3>
      <div className="space-y-2 flex-1">
        {tasks.map(t => (
          <div key={t.id} className="flex items-center gap-3 p-2 hover:bg-m3-surfaceLow rounded-lg transition-colors">
            <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} className="w-4 h-4 rounded text-m3-primary cursor-pointer" />
            <div className="flex-1 flex justify-between items-center gap-2">
              <span className={`text-xs ${t.done ? "text-m3-onSurfaceVariant line-through" : "text-m3-onSurface"}`}>{t.text}</span>
              {!t.done && <Link href={t.href} className="text-xs text-m3-primary font-medium hover:underline">Buka</Link>}
            </div>
          </div>
        ))}
      </div>
      {allDone && (
        <div className="mt-4 p-3 bg-m3-secondaryContainer rounded-xl text-center">
          <p className="text-xs font-medium text-m3-onSecondaryContainer">Agenda belajar hari ini telah ditandai selesai.</p>
        </div>
      )}
    </div>
  );
}
