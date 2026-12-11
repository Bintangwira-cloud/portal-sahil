"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, addDoc, doc, deleteDoc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { Trash2, Plus, Upload, Library, FileText, Loader2, ArrowLeft, BookOpen } from "lucide-react";
import { 
  MATA_PELAJARAN_DAUROH, 
  MATA_PELAJARAN_MTI, 
  MATA_PELAJARAN_SMA, 
  MATA_PELAJARAN_SD,
  isDaurohSubject 
} from "@/lib/constants";
import { MUQORROR_CATALOG } from "@/lib/muqorror-catalog";

export default function BankMateriAdmin() {
  const { user } = useAuth();
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [filterCategory, setFilterCategory] = useState<"all" | "dauroh" | "school">("all");

  // Form State
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(MATA_PELAJARAN_DAUROH[0]);
  const [customSubject, setCustomSubject] = useState("");
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const db = getDb();
      if (!db) return;
      const snap = await getDocs(collection(db, "books"));
      setBooks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSubject = subject === "KUSTOM_MANUAL" ? customSubject.trim() : subject;
    if (!title || !finalSubject || !file) {
      return alert("Mohon lengkapi judul, mapel/kategori, dan file TXT.");
    }

    setIsUploading(true);
    try {
      const db = getDb();
      if (!db) return;

      const text = await file.text();
      const CHUNK_SIZE = 500000;
      const chunks: string[] = [];
      for (let i = 0; i < text.length; i += CHUNK_SIZE) {
        chunks.push(text.slice(i, i + CHUNK_SIZE));
      }
      
      // Save metadata to 'books'
      const bookRef = await addDoc(collection(db, "books"), {
        title,
        subject: finalSubject,
        sizeBytes: file.size,
        totalChunks: chunks.length,
        createdAt: new Date().toISOString(),
        uploadedBy: (user as any)?.name || "Admin"
      });

      // Save content to 'books_content' with chunks support
      await setDoc(doc(db, "books_content", bookRef.id), {
        content: chunks[0] || "",
        chunks: chunks,
        totalLength: text.length
      });

      alert("Materi berhasil diunggah ke Bank Materi!");
      setTitle("");
      setCustomSubject("");
      setFile(null);
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = "";
      
      fetchBooks();
    } catch (e: any) {
      console.error(e);
      alert("Gagal mengunggah: " + e.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus materi ini dari Bank Materi?")) return;
    
    try {
      const db = getDb();
      if (!db) return;
      
      await deleteDoc(doc(db, "books", id));
      await deleteDoc(doc(db, "books_content", id));
      
      setBooks(books.filter(b => b.id !== id));
    } catch (e: any) {
      console.error(e);
      alert("Gagal menghapus: " + e.message);
    }
  };

  const filteredBooks = books.filter(b => {
    if (filterCategory === "dauroh") return isDaurohSubject(b.subject);
    if (filterCategory === "school") return !isDaurohSubject(b.subject);
    return true;
  });

  const daurohCount = books.filter(b => isDaurohSubject(b.subject)).length;
  const schoolCount = books.filter(b => !isDaurohSubject(b.subject)).length;

  if (loading) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-m3-primary" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-m3-onSurfaceVariant mb-1.5">
            <Link href="/dashboard/admin/arsip-pembelajaran" className="text-m3-primary hover:underline">
              Pusat arsip pembelajaran
            </Link>
            <span>/</span>
            <span>Bank materi</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-mti-navy rounded-xl text-white flex items-center justify-center shrink-0">
              <Library className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-m3-onSurface">Kelola bank materi</h1>
              <p className="text-m3-onSurfaceVariant text-xs sm:text-sm mt-0.5">
                Unggah bahan ajar, modul dauroh, atau bank soal TXT untuk asatidzah dan ujian evaluasi.
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/dashboard/admin/arsip-pembelajaran"
          className="h-9 px-4 bg-m3-surface hover:bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-xs font-medium flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} /> Kembali ke pusat arsip
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Tambah Materi */}
        <div className="lg:col-span-1">
          <div className="bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline">
            <h2 className="text-base font-semibold text-m3-onSurface mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-m3-primary" strokeWidth={1.5} /> Tambah materi baru
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5 text-m3-onSurfaceVariant">
                  Judul materi / kitab
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Kitab Ushul Tsalatsah / Modul Dauroh"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant/70 rounded-xl text-base sm:text-sm focus:outline-none focus:border-m3-primary"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-m3-onSurfaceVariant">
                    Mata pelajaran / kategori
                  </label>
                  {isDaurohSubject(subject === "KUSTOM_MANUAL" ? customSubject : subject) && (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer">
                      Bebas jadwal
                    </span>
                  )}
                </div>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-base sm:text-sm focus:outline-none focus:border-m3-primary"
                >
                  <optgroup label="Materi pelajaran dauroh (bebas jadwal)">
                    {MATA_PELAJARAN_DAUROH.map((d) => (
                      <option key={`dauroh-${d}`} value={d}>{d}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Ma'had Ta'shil Ilmu (MTI) / Marwah">
                    {MATA_PELAJARAN_MTI.map((m) => (
                      <option key={`mti-${m}`} value={m}>{m}</option>
                    ))}
                  </optgroup>
                  <optgroup label="SMA Sahil">
                    {MATA_PELAJARAN_SMA.filter((m) => !MATA_PELAJARAN_MTI.includes(m)).map((m) => (
                      <option key={`sma-${m}`} value={m}>{m}</option>
                    ))}
                  </optgroup>
                  <optgroup label="SD Sahil">
                    {MATA_PELAJARAN_SD.filter((m) => !MATA_PELAJARAN_MTI.includes(m) && !MATA_PELAJARAN_SMA.includes(m)).map((m) => (
                      <option key={`sd-${m}`} value={m}>{m}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Lainnya">
                    <option value="KUSTOM_MANUAL">Tulis nama mapel / dauroh kustom...</option>
                  </optgroup>
                </select>

                {subject === "KUSTOM_MANUAL" && (
                  <div className="mt-2.5 space-y-1">
                    <label className="block text-xs font-medium text-m3-onSurfaceVariant">
                      Nama mapel / dauroh kustom
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Dauroh Fiqih Ramadhan 1447 H"
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      className="w-full h-10 px-3 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface placeholder:text-m3-onSurfaceVariant/70 rounded-xl text-base sm:text-sm focus:outline-none focus:border-m3-primary"
                    />
                  </div>
                )}

                <p className="text-xs text-m3-onSurfaceVariant mt-2 leading-relaxed">
                  Catatan: materi dauroh bersifat mandiri dan tidak terikat jadwal pelajaran kelas harian.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-m3-onSurfaceVariant">
                  Unggah file (.txt)
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept=".txt"
                  required
                  onChange={handleFileChange}
                  className="w-full p-2 bg-m3-surfaceLow border border-m3-outline text-m3-onSurface rounded-xl text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-m3-primaryContainer file:text-m3-onPrimaryContainer cursor-pointer"
                />
              </div>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full h-10 bg-mti-navy hover:opacity-95 text-white font-medium rounded-xl flex items-center justify-center gap-2 mt-4 disabled:opacity-60 cursor-pointer text-sm"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Upload className="w-4 h-4" strokeWidth={1.5} />}
                {isUploading ? "Mengunggah..." : "Unggah materi"}
              </button>
            </form>
          </div>
        </div>

        {/* Daftar Materi */}
        <div className="lg:col-span-2">
          <div className="bg-m3-surface p-6 rounded-2xl shadow-m3-1 border border-m3-outline">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-m3-onSurface flex items-center gap-2 tabular-nums">
                <FileText className="w-4 h-4 text-m3-primary" strokeWidth={1.5} /> Daftar bank materi ({books.length})
              </h2>

              <div className="flex items-center gap-1 p-1 bg-m3-surfaceLow rounded-xl border border-m3-outline text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setFilterCategory("all")}
                  className={`h-8 px-3 rounded-lg cursor-pointer tabular-nums ${
                    filterCategory === "all"
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Semua ({books.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterCategory("dauroh")}
                  className={`h-8 px-3 rounded-lg cursor-pointer flex items-center gap-1.5 tabular-nums ${
                    filterCategory === "dauroh"
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  <span>Dauroh</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                    filterCategory === "dauroh" ? "bg-white/20 text-white" : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                  }`}>
                    {daurohCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterCategory("school")}
                  className={`h-8 px-3 rounded-lg cursor-pointer tabular-nums ${
                    filterCategory === "school"
                      ? "bg-mti-navy text-white"
                      : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Sekolah ({schoolCount})
                </button>
              </div>
            </div>

            {filteredBooks.length === 0 ? (
              <div className="text-center py-12 bg-m3-surfaceLow rounded-xl border border-dashed border-m3-outline">
                <Library className="w-10 h-10 text-m3-onSurfaceVariant mx-auto mb-3 opacity-60" strokeWidth={1.5} />
                <p className="text-sm text-m3-onSurfaceVariant font-medium">
                  {filterCategory === "dauroh"
                    ? "Belum ada materi pelajaran dauroh yang diunggah."
                    : filterCategory === "school"
                    ? "Belum ada materi pelajaran sekolah di bank materi."
                    : "Belum ada materi di bank materi."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {filteredBooks.map((b) => {
                  const isDauroh = isDaurohSubject(b.subject);
                  const sizeKb = Math.max(1, Math.round((b.sizeBytes || b.totalLength || 0) / 1024));

                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-4 rounded-xl border border-m3-outline bg-m3-surfaceLow hover:bg-m3-surface"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isDauroh
                            ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                            : "bg-m3-primaryContainer text-m3-onPrimaryContainer"
                        }`}>
                          {isDauroh ? <BookOpen className="w-5 h-5" strokeWidth={1.5} /> : <FileText className="w-5 h-5" strokeWidth={1.5} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-m3-onSurface text-sm truncate">{b.title}</h3>
                            {isDauroh && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                Bebas jadwal
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-m3-onSurfaceVariant mt-0.5 tabular-nums">
                            <span className={isDauroh ? "text-m3-tertiary font-medium" : "font-medium text-m3-onSurface"}>{b.subject}</span>
                            {" "}• {sizeKb} KB • Diunggah {b.uploadedBy || "Admin"} • {b.createdAt ? new Date(b.createdAt).toLocaleDateString("id-ID") : "-"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(b.id)}
                        aria-label={`Hapus ${b.title}`}
                        className="p-2 text-m3-error hover:bg-m3-errorContainer rounded-xl cursor-pointer shrink-0 ml-2"
                        title="Hapus materi"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Aset Muqorror Bawaan (16 Kitab MTI & SMA) */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-m3-outline">
              <div>
                <h2 className="text-base font-bold text-m3-onSurface flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-m3-primary" strokeWidth={1.5} />
                  Aset Muqorror Bawaan (16 Kitab MTI &amp; SMA)
                </h2>
                <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                  Tersedia otomatis untuk klik cepat capaian harian jurnal KBM &amp; rujukan pembuatan soal Ujian AI tanpa perlu unggah ulang.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer w-fit shrink-0 tabular-nums">
                {MUQORROR_CATALOG.length} Kitab Aktif
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {MUQORROR_CATALOG.map((asset) => (
                <div
                  key={asset.id}
                  className="p-3.5 rounded-xl border border-m3-outline bg-m3-surfaceLow flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm text-m3-onSurface truncate">{asset.title}</h3>
                    </div>
                    <p className="text-xs text-m3-primary font-medium truncate">{asset.subject}</p>
                    <p className="text-xs text-m3-onSurfaceVariant tabular-nums">
                      {asset.author} • Hal. {asset.minPage}–{asset.maxPage} ({asset.quickSections.length} bab cepat)
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer shrink-0">
                    Aktif untuk Ujian AI &amp; Jurnal
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
