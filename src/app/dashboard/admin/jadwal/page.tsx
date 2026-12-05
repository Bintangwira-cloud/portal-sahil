"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, writeBatch } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { Calendar, Save, Clock, BookOpen, User, Plus, Trash2, RefreshCw, Share2, Loader2 } from "lucide-react";
import { AdminScheduleWhatsAppShare } from "@/components/AdminScheduleWhatsAppShare";
import {
  MATA_PELAJARAN,
  KATEGORI_SEKOLAH,
  getClassesForCategory,
  HARI,
  getScheduleSlots,
  ScheduleSlot,
  getClassId,
  normalizeClassName,
  normalizeTeacherName,
  getEquivalentClasses,
  DAFTAR_ASATIDZAH_STANDAR,
} from "@/lib/constants";
import { compareScheduleSlots } from "@/lib/utils/date";

export default function AdminJadwal() {
  const { user } = useAuth();
  
  const [selectedCategory, setSelectedCategory] = useState("SMA");
  const [selectedAngkatan, setSelectedAngkatan] = useState(getClassesForCategory("SMA")[0]);
  const [selectedHari, setSelectedHari] = useState<string>(HARI[0]);
  
  const [scheduleData, setScheduleData] = useState<Record<string, { subject: string, teacher: string, teacherId?: string }>>({});
  const [slotDefs, setSlotDefs] = useState<ScheduleSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [batchSyncing, setBatchSyncing] = useState(false);
  const [showWaShare, setShowWaShare] = useState(false);
  const [registeredTeachers, setRegisteredTeachers] = useState<string[]>([]);

  // Fetch registered teachers
  useEffect(() => {
    const fetchTeachers = async () => {
      const db = getDb();
      if (!db) return;
      try {
        const q = query(collection(db, "users"), where("role", "==", "guru"));
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => normalizeTeacherName(d.data().name || "")).filter((n) => n !== "-");
        setRegisteredTeachers(list);
      } catch (e) {
        console.error("Gagal memuat daftar ustadz:", e);
      }
    };
    fetchTeachers();
  }, []);

  // Combined unique standardized teacher list for autocomplete
  const teacherOptions = useMemo(() => {
    const set = new Set<string>(DAFTAR_ASATIDZAH_STANDAR);
    registeredTeachers.forEach((t) => set.add(t));
    return Array.from(set).sort();
  }, [registeredTeachers]);

  // Load schedule from Firestore
  useEffect(() => {
    const fetchSchedule = async () => {
      const db = getDb();
      if (!db) return;
      
      setLoading(true);
      try {
        const canonical = normalizeClassName(selectedAngkatan);
        const classId = getClassId(selectedAngkatan);
        const equivalents = getEquivalentClasses(selectedAngkatan);

        // 1. Candidate IDs
        const candidateDocIds = [
          `${classId}_${selectedHari}`,
          `${selectedAngkatan}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
          `${canonical}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, "")
        ];

        equivalents.forEach(eq => {
          candidateDocIds.push(`${eq}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""));
        });

        let foundData: any = null;
        for (const cId of candidateDocIds) {
          const snap = await getDoc(doc(db, "schedules", cId));
          if (snap.exists()) {
            const d = snap.data();
            if (d && d.slots && Object.keys(d.slots).length > 0) {
              foundData = d;
              break;
            }
          }
        }

        // 2. Query fallback if not found by direct docId
        if (!foundData) {
          const q = query(
            collection(db, "schedules"),
            where("hari", "==", selectedHari)
          );
          const snapSched = await getDocs(q);
          snapSched.forEach(d => {
            const data = d.data();
            const angkatan = data.angkatan || data.className || "";
            const norm = normalizeClassName(angkatan);
            if (
              data.classId === classId ||
              norm === canonical ||
              equivalents.includes(angkatan) ||
              angkatan === selectedAngkatan
            ) {
              if (data.slots && Object.keys(data.slots).length > 0) {
                foundData = data;
              }
            }
          });
        }

        if (foundData) {
          setScheduleData(foundData.slots || {});
          if (foundData.slotDefs && foundData.slotDefs.length > 0) {
            setSlotDefs([...foundData.slotDefs].sort(compareScheduleSlots));
          } else {
            setSlotDefs(getScheduleSlots(selectedHari, selectedAngkatan).sort(compareScheduleSlots));
          }
        } else {
          setScheduleData({});
          setSlotDefs(getScheduleSlots(selectedHari, selectedAngkatan).sort(compareScheduleSlots));
        }
      } catch (err) {
        console.error("Gagal memuat jadwal:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSchedule();
  }, [selectedAngkatan, selectedHari]);

  const handleChange = (slotId: string, field: "subject" | "teacher", value: string) => {
    setScheduleData(prev => ({
      ...prev,
      [slotId]: {
        ...prev[slotId],
        [field]: value
      }
    }));
  };

    const handleSendReminder = async () => {
    if (!confirm("Kirim email pengingat jadwal hari ini ke seluruh ustadz yang memiliki jadwal? (Sistem otomatis mengirim setiap jam 6 pagi)")) return;
    setSendingEmail(true);
    try {
      const res = await fetch("/api/cron/guru-reminders?force=true");
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Berhasil mengirim pengingat ke ustadz.");
      } else {
        alert("Gagal: " + (data.error || data.message));
      }
    } catch (err) {
      alert("Terjadi kesalahan saat mengirim pengingat.");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSave = async () => {
    const db = getDb();
    if (!db) return;
    
    setSaving(true);
    try {
      const classId = getClassId(selectedAngkatan);
      const canonicalName = normalizeClassName(selectedAngkatan);
      const docId = `${classId}_${selectedHari}`;
      const docRef = doc(db, "schedules", docId);
      
      const activeSlotIds = new Set(slotDefs.map((s) => s.id));
      const cleanSlots: Record<string, any> = {};
      Object.entries(scheduleData).forEach(([k, v]) => {
        if (activeSlotIds.has(k)) {
          cleanSlots[k] = {
            ...v,
            teacher: v.teacher ? normalizeTeacherName(v.teacher) : "",
          };
        }
      });

      await setDoc(docRef, {
        classId,
        className: canonicalName,
        angkatan: canonicalName,
        hari: selectedHari,
        slots: cleanSlots,
        slotDefs: slotDefs,
        updatedAt: Date.now(),
        updatedBy: user?.name || "Admin"
      });

      // Cleanup legacy non-canonical documents if any exist
      const equivalents = getEquivalentClasses(selectedAngkatan);
      const legacyCandidateIds = [
        `${selectedAngkatan}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
        `${canonicalName}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""),
      ];
      equivalents.forEach(eq => {
        legacyCandidateIds.push(`${eq}_${selectedHari}`.replace(/\s+/g, "_").replace(/[()]/g, ""));
      });
      for (const candId of legacyCandidateIds) {
        if (candId !== docId) {
          try {
            await deleteDoc(doc(db, "schedules", candId));
          } catch {}
        }
      }
      
      alert("Jadwal berhasil disimpan.");
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan jadwal.");
    } finally {
      setSaving(false);
    }
  };

  
  const handleBatchNormalizeDatabase = async () => {
    if (!confirm("Apakah Anda yakin ingin menstandarisasikan seluruh nama ustadz di seluruh jadwal database Firestore? Semua variasi penulisan lama (misal: 'Coach Nur Udin', 'UST NUR UDIN', 'Ust Ryan') akan langsung diperbarui menjadi nama resmi yang seragam.")) return;
    
    const db = getDb();
    if (!db) return;
    setBatchSyncing(true);
    try {
      const snap = await getDocs(collection(db, "schedules"));
      const batch = writeBatch(db);
      let updatedCount = 0;

      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.slots && Object.keys(data.slots).length > 0) {
          let changed = false;
          const newSlots: Record<string, any> = {};
          Object.entries(data.slots).forEach(([slotId, s]: [string, any]) => {
            if (s && s.teacher) {
              const norm = normalizeTeacherName(s.teacher);
              if (norm !== s.teacher && norm !== "-") {
                changed = true;
                newSlots[slotId] = { ...s, teacher: norm };
              } else {
                newSlots[slotId] = s;
              }
            } else {
              newSlots[slotId] = s;
            }
          });

          if (changed) {
            batch.update(docSnap.ref, { slots: newSlots, updatedAt: Date.now(), updatedBy: "System Batch Normalizer" });
            updatedCount++;
          }
        }
      });

      if (updatedCount > 0) {
        await batch.commit();
        alert(`Berhasil menstandarisasikan ${updatedCount} dokumen jadwal di database Firestore.`);
        window.location.reload();
      } else {
        alert("Semua dokumen jadwal di database sudah rapi dan terstandarisasi.");
      }
    } catch (err) {
      console.error("Gagal sinkronisasi database:", err);
      alert("Gagal melakukan standarisasi database.");
    } finally {
      setBatchSyncing(false);
    }
  };

  if (!user || user.role !== "admin") return <div className="p-4 text-m3-error font-medium">Akses ditolak. Khusus Admin.</div>;

  return (
    <div className="space-y-6">
      {/* Datalist for standardized teacher selection */}
      <datalist id="teachers-autocomplete-list">
        {teacherOptions.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-m3-surface p-5 sm:p-6 rounded-2xl shadow-m3-1 border border-m3-outline transition-colors">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-m3-onSurface flex items-center gap-2.5">
            <Calendar className="text-m3-primary h-6 w-6" strokeWidth={1.5} />
            <span>Jadwal Pelajaran</span>
          </h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium mt-1">
            Kelola jadwal KBM per kelas, hari, dan penugasan asatidzah.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowWaShare(!showWaShare)}
            className={`min-h-[38px] px-3.5 py-2 font-medium rounded-xl text-xs flex items-center gap-1.5 border transition-colors cursor-pointer ${
              showWaShare
                ? "bg-m3-secondary text-m3-onSecondary border-m3-secondary"
                : "bg-m3-secondaryContainer hover:opacity-95 text-m3-onSecondaryContainer border-m3-outline"
            }`}
            title="Bagikan draf pengingat jadwal KBM ke grup WhatsApp kelas santri"
          >
            <Share2 className="w-4 h-4" strokeWidth={1.5} />
            <span>{showWaShare ? "Tutup Share WA" : "Share ke WA"}</span>
          </button>
          <Link
            href="/dashboard?timeframe=minggu_ini"
            className="min-h-[38px] px-3.5 py-2 bg-m3-primaryContainer hover:opacity-95 text-m3-onPrimaryContainer font-medium rounded-xl text-xs flex items-center gap-1.5 border border-m3-outline transition-colors"
            title="Lihat status dan rekap pengisian jurnal KBM seluruh ustadz selama sepekan"
          >
            <BookOpen className="w-4 h-4" strokeWidth={1.5} />
            <span>Rekap Jurnal Mingguan</span>
          </Link>
          <button 
            type="button"
            onClick={handleBatchNormalizeDatabase} 
            disabled={loading || saving || batchSyncing}
            className="min-h-[38px] px-3.5 py-2 bg-m3-tertiaryContainer hover:opacity-95 text-m3-onTertiaryContainer border border-m3-outline rounded-xl font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 text-xs cursor-pointer"
            title="Bersihkan dan seragamkan seluruh variasi nama ustadz di semua dokumen jadwal Firestore"
          >
            {batchSyncing ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>{batchSyncing ? "Menstandarisasi..." : "Standarisasi DB"}</span>
          </button>
          <button 
            type="button"
            onClick={() => {
              const newId = `custom_${Date.now()}`;
              setSlotDefs([...slotDefs, { id: newId, name: `Sesi Baru`, time: `00.00 - 00.00 WIB`, target: [selectedAngkatan] }]);
            }}
            disabled={loading || saving}
            className="min-h-[38px] px-3.5 py-2 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-xl font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>Tambah Sesi</span>
          </button>
          <button 
            type="button"
            onClick={handleSendReminder} 
            disabled={loading || saving || sendingEmail}
            className="min-h-[38px] px-3.5 py-2 bg-m3-surfaceLow hover:bg-m3-outlineVariant text-m3-onSurface border border-m3-outline rounded-xl font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 text-xs cursor-pointer"
          >
            {sendingEmail && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
            <span>{sendingEmail ? "Mengirim..." : "Kirim Notif Ustadz"}</span>
          </button>
          <button 
            type="button"
            onClick={handleSave} 
            disabled={loading || saving}
            className="min-h-[38px] px-4 py-2 bg-mti-navy hover:opacity-95 text-white rounded-xl font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 text-xs cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" strokeWidth={1.5} />
                <span>Simpan Jadwal</span>
              </>
            )}
          </button>
        </div>
      </div>

      {showWaShare && (
        <div className="mb-6">
          <AdminScheduleWhatsAppShare />
        </div>
      )}

      <div className="bg-m3-surface p-5 sm:p-6 rounded-2xl shadow-m3-1 border border-m3-outline transition-colors">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-full">
              <label htmlFor="jadwal-category" className="block text-xs font-semibold text-m3-onSurface mb-2">
                Kategori Jenjang
              </label>
              <select 
                id="jadwal-category"
                value={selectedCategory} 
                onChange={e => {
                  const cat = e.target.value;
                  setSelectedCategory(cat);
                  setSelectedAngkatan(getClassesForCategory(cat)[0] || "");
                }}
                className="w-full min-h-[40px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm font-medium outline-none focus:border-m3-primary focus:bg-m3-surface text-m3-onSurface transition-colors"
              >
                {KATEGORI_SEKOLAH.filter(k => k !== "Lainnya").map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div className="w-full">
              <label htmlFor="jadwal-class" className="block text-xs font-semibold text-m3-onSurface mb-2">
                Pilih Kelas
              </label>
              <select 
                id="jadwal-class"
                value={selectedAngkatan} onChange={e => setSelectedAngkatan(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-sm font-medium outline-none focus:border-m3-primary focus:bg-m3-surface text-m3-onSurface transition-colors"
              >
                {getClassesForCategory(selectedCategory).map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          </div>
          <div>
            <span className="block text-xs font-semibold text-m3-onSurface mb-2">Pilih Hari</span>
            <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
              {HARI.map(h => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setSelectedHari(h)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl font-medium text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer ${
                    selectedHari === h
                      ? "bg-mti-navy text-white"
                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline hover:text-m3-onSurface"
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-m3-onSurfaceVariant">
            <Loader2 className="w-6 h-6 animate-spin text-m3-primary" strokeWidth={1.5} />
            <span className="text-sm font-medium">Memuat jadwal...</span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-2.5 bg-m3-surfaceLow rounded-xl border border-m3-outlineVariant text-xs font-semibold text-m3-onSurfaceVariant">
              <div className="col-span-3 flex items-center gap-2"><Clock className="w-4 h-4" strokeWidth={1.5} /> Waktu &amp; Sesi</div>
              <div className="col-span-4 flex items-center gap-2"><BookOpen className="w-4 h-4" strokeWidth={1.5} /> Mata Pelajaran</div>
              <div className="col-span-4 flex items-center gap-2"><User className="w-4 h-4" strokeWidth={1.5} /> Pengajar (Ustadz)</div>
              <div className="col-span-1 text-center">Aksi</div>
            </div>

            {slotDefs.map((slot) => (
              <div key={slot.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center p-4 border border-m3-outlineVariant rounded-xl hover:bg-m3-surfaceLow/60 transition-colors">
                <div className="md:col-span-3">
                  <input
                    type="text"
                    aria-label="Nama sesi"
                    value={slot.name}
                    onChange={(e) => {
                      const newDefs = [...slotDefs];
                      const idx = newDefs.findIndex(s => s.id === slot.id);
                      if(idx !== -1) {
                        newDefs[idx].name = e.target.value;
                        setSlotDefs(newDefs);
                      }
                    }}
                    className="w-full font-semibold text-base sm:text-sm text-m3-onSurface bg-transparent border-b border-transparent hover:border-m3-outline focus:border-m3-primary outline-none mb-1 px-1"
                  />
                  <input
                    type="text"
                    aria-label="Waktu sesi"
                    value={slot.time}
                    onChange={(e) => {
                      const newDefs = [...slotDefs];
                      const idx = newDefs.findIndex(s => s.id === slot.id);
                      if(idx !== -1) {
                        newDefs[idx].time = e.target.value;
                        setSlotDefs(newDefs);
                      }
                    }}
                    className="w-full text-base sm:text-xs text-m3-onSurfaceVariant font-medium tabular-nums bg-transparent border-b border-transparent hover:border-m3-outline focus:border-m3-primary outline-none px-1"
                  />
                </div>
                <div className="md:col-span-4">
                  <select
                    aria-label={`Mata pelajaran ${slot.name}`}
                    value={scheduleData[slot.id]?.subject || ""}
                    onChange={e => handleChange(slot.id, "subject", e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-sm outline-none focus:border-m3-primary focus:bg-m3-surface font-medium"
                  >
                    <option value="">Kosong / Istirahat</option>
                    {MATA_PELAJARAN.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="md:col-span-4">
                  <input
                    type="text"
                    aria-label={`Pengajar ${slot.name}`}
                    list="teachers-autocomplete-list"
                    placeholder="Pilih / ketik nama Ustadz..."
                    value={scheduleData[slot.id]?.teacher || ""}
                    onChange={e => handleChange(slot.id, "teacher", e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant rounded-xl text-base sm:text-sm outline-none focus:border-m3-primary focus:bg-m3-surface font-medium"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end md:justify-center">
                  <button 
                    type="button"
                    aria-label={`Hapus sesi ${slot.name}`}
                    onClick={() => {
                      if(confirm("Hapus sesi ini?")) {
                        setSlotDefs(prev => prev.filter(s => s.id !== slot.id));
                        setScheduleData(prev => {
                          const next = { ...prev };
                          delete next[slot.id];
                          return next;
                        });
                      }
                    }}
                    className="min-w-[36px] min-h-[36px] p-2 text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}

            {slotDefs.length === 0 && (
              <div className="text-center py-8 text-sm text-m3-onSurfaceVariant bg-m3-surfaceLow rounded-xl border border-dashed border-m3-outline">
                Tidak ada sesi belajar untuk {selectedAngkatan} pada hari {selectedHari}.
              </div>
            )}
            
            <div className="mt-6 pt-6 border-t border-m3-outlineVariant flex flex-col sm:flex-row justify-end gap-3">
              <button 
                type="button"
                onClick={() => {
                  const newId = `custom_${Date.now()}`;
                  setSlotDefs([...slotDefs, { id: newId, name: `Sesi Baru`, time: `00.00 - 00.00 WIB`, target: [selectedAngkatan] }]);
                }}
                disabled={loading || saving}
                className="min-h-[42px] px-5 py-2.5 bg-m3-secondary hover:opacity-95 text-m3-onSecondary rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
                <span>Tambah Sesi</span>
              </button>
              <button 
                type="button"
                onClick={handleSave} 
                disabled={loading || saving}
                className="min-h-[42px] px-5 py-2.5 bg-mti-navy hover:opacity-95 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" strokeWidth={1.5} />
                    <span>Simpan Jadwal</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
