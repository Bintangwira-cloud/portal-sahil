"use client";

import { useState, useEffect } from "react";
import { getDb } from "@/lib/firebase";
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, setDoc, getDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { 
  Megaphone, Plus, Trash2, Save, Users, Calendar, Image as ImageIcon, 
  Link as LinkIcon, Download, Edit2, FileQuestion, Check, X, 
  Award, ExternalLink, RefreshCw, BookOpen, FileSpreadsheet, Copy, CheckCheck, MessageCircle 
} from "lucide-react";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { extractPageMarkers } from "@/lib/utils/book-extractor";
import { generateDaurohCertificate } from "@/lib/utils/certificate";
import { MUQORROR_CATALOG, isMuqorrorBookId, getMuqorrorById } from "@/lib/muqorror-catalog";

export default function DaurohAdmin() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [daurohs, setDaurohs] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);

  // Form States (Create)
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [hasCertificate, setHasCertificate] = useState(false); // Default: Opsional (false)
  const [certificateTemplateUrl, setCertificateTemplateUrl] = useState("");
  const [whatsappGroupUrl, setWhatsappGroupUrl] = useState("");
  const [quota, setQuota] = useState<number>(100);

  // View States
  const [viewingDauroh, setViewingDauroh] = useState<string | null>(null);

  // Edit Dauroh State
  const [editingDauroh, setEditingDauroh] = useState<any | null>(null);

  // Manage Exam State
  const [managingExamDauroh, setManagingExamDauroh] = useState<any | null>(null);
  const [examTitle, setExamTitle] = useState("");
  const [examPassingGrade, setExamPassingGrade] = useState(60);
  const [examQuestionLimit, setExamQuestionLimit] = useState<number | "all" | "custom">("all");
  const [customExamLimit, setCustomExamLimit] = useState<number>(10);
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [examLoading, setExamLoading] = useState(false);
  const [aiPromptTopic, setAiPromptTopic] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState<number | "custom">(10);
  const [customAiCount, setCustomAiCount] = useState<number>(15);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [bankBooks, setBankBooks] = useState<any[]>([]);
  const [selectedBookId, setSelectedBookId] = useState("");
  const [aiSourceMode, setAiSourceMode] = useState<"desc" | "bank">("bank");
  const [aiStartPage, setAiStartPage] = useState<string>("");
  const [aiEndPage, setAiEndPage] = useState<string>("");
  const [detectedPages, setDetectedPages] = useState<{ min: number; max: number; count: number } | null>(null);
  const [detectingBookPages, setDetectingBookPages] = useState<boolean>(false);
  const [quizFormat, setQuizFormat] = useState<"tf" | "mc">("tf"); // Default: Benar / Salah ("tf")
  const [quizLanguage, setQuizLanguage] = useState<"id" | "ar">("id"); // Default: Bahasa Indonesia ("id")
  const [copiedDaurohId, setCopiedDaurohId] = useState<string | null>(null);

  // Helper: auto-detect page markers from selected Bank Materi or Muqorror book
  const detectPagesForBook = async (bookId: string) => {
    if (!bookId) {
      setDetectedPages(null);
      setAiStartPage("");
      setAiEndPage("");
      return;
    }
    if (isMuqorrorBookId(bookId)) {
      const asset = getMuqorrorById(bookId);
      if (asset) {
        setDetectedPages({ min: asset.minPage, max: asset.maxPage, count: asset.totalPages });
        setAiStartPage(String(asset.minPage));
        setAiEndPage(String(asset.maxPage));
      } else {
        setDetectedPages(null);
      }
      return;
    }
    setDetectingBookPages(true);
    try {
      const db = getDb();
      if (!db) return;
      const docSnap = await getDoc(doc(db, "books_content", bookId));
      if (docSnap.exists()) {
        const bData = docSnap.data();
        const content = bData.chunks && Array.isArray(bData.chunks) ? bData.chunks.join("") : bData.content || "";
        const markers = extractPageMarkers(content);
        if (markers.length > 0) {
          const pNums = markers.map(m => m.pageNumber).filter(p => !isNaN(p) && p > 0);
          const minP = Math.min(...pNums);
          const maxP = Math.max(...pNums);
          setDetectedPages({ min: minP, max: maxP, count: pNums.length });
          setAiStartPage(String(minP));
          setAiEndPage(String(maxP));
        } else {
          setDetectedPages(null);
          setAiStartPage("");
          setAiEndPage("");
        }
      }
    } catch (e) {
      console.error("Gagal mendeteksi halaman buku:", e);
    } finally {
      setDetectingBookPages(false);
    }
  };

  // Helper: check if string contains Arabic characters
  const isArabicText = (text: string) => /[\u0600-\u06FF]/.test(text || "");

  // Helper: switch individual question type between tf (Benar/Salah) and mc (ABC)
  const switchQuestionType = (qIdx: number, newType: "tf" | "mc") => {
    setExamQuestions(prev => prev.map((item, idx) => {
      if (idx !== qIdx) return item;
      const isArabic = item.language === "ar" || quizLanguage === "ar" || isArabicText(item.question || "");
      if (newType === "tf") {
        return {
          ...item,
          type: "tf",
          options: isArabic ? ["صحيح", "خطأ"] : ["Benar", "Salah"],
          correctIndex: item.correctIndex === 1 ? 1 : 0
        };
      } else {
        const existingOpts = Array.isArray(item.options) ? item.options : [];
        let newOpts = [...existingOpts];
        while (newOpts.length < 3) {
          newOpts.push("");
        }
        return {
          ...item,
          type: "mc",
          options: newOpts,
          correctIndex: Math.min(item.correctIndex || 0, newOpts.length - 1)
        };
      }
    }));
  };

  // Helper: auto-convert Google Drive sharing URL to direct image stream
  const convertGoogleDriveUrl = (rawUrl: string) => {
    if (!rawUrl) return "";
    const trimmed = rawUrl.trim();
    const match = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
    return trimmed;
  };

  const handleCertificateUrlChange = (val: string) => {
    setCertificateTemplateUrl(convertGoogleDriveUrl(val));
  };

  const compressImage = (file: File, maxDim: number, quality: number, callback: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL("image/jpeg", quality);
          callback(compressed);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Dedicated Poster Compressor: 4:5 Instagram Portrait (max 1080 x 1350 px)
  const compressPosterImage = (file: File, callback: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const targetMaxWidth = 1080;
        const targetMaxHeight = 1350;

        let w = img.width;
        let h = img.height;

        const widthScale = targetMaxWidth / w;
        const heightScale = targetMaxHeight / h;
        const scale = Math.min(1, widthScale, heightScale);

        w = Math.round(w * scale);
        h = Math.round(h * scale);

        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL("image/jpeg", 0.88);
          callback(compressed);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Harap pilih file gambar (JPG atau PNG).");
      return;
    }
    compressImage(file, 800, 0.85, (url) => setCertificateTemplateUrl(url));
  };

  const handlePosterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Harap pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }
    compressPosterImage(file, (url) => setPosterUrl(url));
  };

  const handleEditPosterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Harap pilih file gambar.");
      return;
    }
    compressPosterImage(file, (url) => {
      setEditingDauroh((prev: any) => ({ ...prev, posterUrl: url }));
    });
  };

  const handleEditCertUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Harap pilih file gambar.");
      return;
    }
    compressImage(file, 800, 0.85, (url) => {
      setEditingDauroh((prev: any) => ({ ...prev, certificateTemplateUrl: url }));
    });
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (managingExamDauroh) {
        setManagingExamDauroh(null);
      } else if (editingDauroh) {
        setEditingDauroh(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [managingExamDauroh, editingDauroh]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;
      
      const daurohSnap = await getDocs(collection(db, "dauroh"));
      setDaurohs(daurohSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const regSnap = await getDocs(collection(db, "dauroh_registrations"));
      setRegistrations(regSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date) return alert("Judul dan tanggal wajib diisi!");

    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;
      
      const newDauroh = {
        title,
        date,
        description,
        youtubeUrl,
        posterUrl,
        hasCertificate: !!hasCertificate,
        certificateTemplateUrl: hasCertificate ? certificateTemplateUrl : "",
        whatsappGroupUrl: whatsappGroupUrl.trim(),
        quota,
        hasExam: false,
        createdAt: Date.now()
      };

      await addDoc(collection(db, "dauroh"), newDauroh);
      alert("Dauroh berhasil ditambahkan!");
      setTitle("");
      setDate("");
      setDescription("");
      setYoutubeUrl("");
      setPosterUrl("");
      setHasCertificate(false);
      setCertificateTemplateUrl("");
      setWhatsappGroupUrl("");
      setQuota(100);
      fetchData();
    } catch (e) {
      console.error(e);
      alert("Gagal menyimpan dauroh.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateDauroh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDauroh) return;

    setLoading(true);
    try {
      const db = getDb();
      if (!db) return;

      await updateDoc(doc(db, "dauroh", editingDauroh.id), {
        title: editingDauroh.title,
        date: editingDauroh.date,
        description: editingDauroh.description,
        youtubeUrl: editingDauroh.youtubeUrl || "",
        posterUrl: editingDauroh.posterUrl || "",
        hasCertificate: !!editingDauroh.hasCertificate,
        certificateTemplateUrl: editingDauroh.hasCertificate ? (editingDauroh.certificateTemplateUrl || "") : "",
        whatsappGroupUrl: (editingDauroh.whatsappGroupUrl || "").trim(),
        quota: Number(editingDauroh.quota) || 100,
        updatedAt: Date.now()
      });

      alert("Dauroh berhasil diperbarui!");
      setEditingDauroh(null);
      fetchData();
    } catch (e) {
      console.error(e);
      alert("Gagal memperbarui dauroh.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus Dauroh ini? Data pendaftar juga akan kehilangan referensinya.")) return;
    try {
      const db = getDb();
      if (!db) return;
      await deleteDoc(doc(db, "dauroh", id));
      fetchData();
    } catch (e) {
      console.error(e);
      alert("Gagal menghapus dauroh.");
    }
  };

  // Helper: Format & normalize phone number for WhatsApp
  const normalizePhone = (raw: string) => {
    const digits = String(raw || "").trim().replace(/[^0-9]/g, "");
    let format62 = digits;
    let format08 = digits;

    if (digits.startsWith("0")) {
      format62 = "62" + digits.slice(1);
      format08 = digits;
    } else if (digits.startsWith("62")) {
      format62 = digits;
      format08 = "0" + digits.slice(2);
    } else if (digits.startsWith("8")) {
      format62 = "62" + digits;
      format08 = "0" + digits;
    }
    return {
      raw,
      format62,
      format08,
      waLink: format62 ? `https://wa.me/${format62}` : ""
    };
  };

  // Helper: Salin semua nomor WA peserta untuk dimasukkan ke grup WhatsApp
  const handleCopyAllPhones = (daurohId: string) => {
    const daurohRegs = registrations.filter(r => r.daurohId === daurohId);
    if (daurohRegs.length === 0) {
      alert("Belum ada peserta yang mendaftar.");
      return;
    }

    const numbers = daurohRegs
      .map(r => normalizePhone(r.whatsapp).format08 || r.whatsapp)
      .filter(Boolean);

    const textToCopy = numbers.join(", ");
    navigator.clipboard.writeText(textToCopy);
    setCopiedDaurohId(daurohId);
    setTimeout(() => setCopiedDaurohId(null), 3000);
    alert(`${numbers.length} Nomor WhatsApp peserta berhasil disalin! Anda bisa langsung mem-paste ke grup WhatsApp atau daftar broadcast.`);
  };

  // Helper: Export peserta dari 1 Dauroh tertentu ke Excel (.xlsx)
  const exportDaurohParticipantsToExcel = (dauroh: any) => {
    const daurohRegs = registrations.filter(r => r.daurohId === dauroh.id);
    if (daurohRegs.length === 0) {
      alert("Belum ada peserta yang terdaftar pada dauroh ini.");
      return;
    }

    const exportRows = daurohRegs.map((r, index) => {
      const phone = normalizePhone(r.whatsapp);
      const dateFormatted = r.createdAt 
        ? new Date(r.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })
        : "-";

      return {
        "No": index + 1,
        "Nama Lengkap": r.name || "-",
        "No. WhatsApp (08xx)": phone.format08 || "-",
        "No. WhatsApp (62xx)": phone.format62 || "-",
        "Tautan Chat WhatsApp": phone.waLink || "-",
        "Kategori / Role": r.role ? r.role.toUpperCase() : "UMUM",
        "Waktu Pendaftaran (WIB)": dateFormatted,
        "Hasil Ujian": r.examScore !== undefined ? `${r.examScore} (${r.examPassed ? 'LULUS' : 'REMIDI'})` : "BELUM UJIAN",
        "Nilai Ujian": r.examScore !== undefined ? r.examScore : "-",
        "Status Kelulusan": r.examScore !== undefined ? (r.examPassed ? "LULUS" : "REMIDI") : "BELUM UJIAN",
        "Status Sertifikat": dauroh.hasCertificate 
          ? ((r.isYoutubePledged || r.examPassed) ? "SIAP KLAIM" : "TERKUNCI")
          : "TIDAK ADA SERTIFIKAT",
        "Judul Acara Dauroh": dauroh.title
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws["!cols"] = [
      { wch: 5 },   // No
      { wch: 28 },  // Nama
      { wch: 18 },  // WA 08
      { wch: 18 },  // WA 62
      { wch: 30 },  // WA Link
      { wch: 15 },  // Kategori
      { wch: 24 },  // Waktu Daftar
      { wch: 18 },  // Hasil Ujian
      { wch: 12 },  // Nilai Ujian
      { wch: 16 },  // Status Kelulusan
      { wch: 16 },  // Status Sertifikat
      { wch: 35 },  // Judul Dauroh
    ];

    const wb = XLSX.utils.book_new();
    const cleanTitle = (dauroh.title || "Dauroh").replace(/[/\\?%*:|"<>]/g, "").slice(0, 30);
    XLSX.utils.book_append_sheet(wb, ws, "Database Peserta");

    const safeFilename = `Database_Peserta_${cleanTitle}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, safeFilename);
  };

  // Helper: Export SELURUH peserta dari SEMUA Dauroh ke Excel (.xlsx)
  const exportAllParticipantsToExcel = () => {
    if (registrations.length === 0) {
      alert("Belum ada data pendaftar dauroh di database.");
      return;
    }

    const exportRows = registrations.map((r, index) => {
      const phone = normalizePhone(r.whatsapp);
      const parentDauroh = daurohs.find(d => d.id === r.daurohId);
      const dateFormatted = r.createdAt 
        ? new Date(r.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })
        : "-";

      return {
        "No": index + 1,
        "Nama Lengkap": r.name || "-",
        "No. WhatsApp (08xx)": phone.format08 || "-",
        "No. WhatsApp (62xx)": phone.format62 || "-",
        "Tautan Chat WhatsApp": phone.waLink || "-",
        "Judul Dauroh": parentDauroh?.title || r.daurohId || "-",
        "Tanggal Acara": parentDauroh?.date ? new Date(parentDauroh.date).toLocaleDateString("id-ID") : "-",
        "Kategori / Role": r.role ? r.role.toUpperCase() : "UMUM",
        "Waktu Pendaftaran (WIB)": dateFormatted,
        "Hasil Ujian": r.examScore !== undefined ? `${r.examScore} (${r.examPassed ? 'LULUS' : 'REMIDI'})` : "BELUM UJIAN",
        "Nilai Ujian": r.examScore !== undefined ? r.examScore : "-",
        "Status Kelulusan": r.examScore !== undefined ? (r.examPassed ? "LULUS" : "REMIDI") : "BELUM UJIAN",
        "Status Sertifikat": parentDauroh?.hasCertificate 
          ? ((r.isYoutubePledged || r.examPassed) ? "SIAP KLAIM" : "TERKUNCI")
          : "TIDAK ADA SERTIFIKAT"
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws["!cols"] = [
      { wch: 5 },   // No
      { wch: 28 },  // Nama
      { wch: 18 },  // WA 08
      { wch: 18 },  // WA 62
      { wch: 30 },  // WA Link
      { wch: 35 },  // Judul Dauroh
      { wch: 16 },  // Tanggal Acara
      { wch: 15 },  // Kategori
      { wch: 24 },  // Waktu Daftar
      { wch: 18 },  // Hasil Ujian
      { wch: 12 },  // Nilai Ujian
      { wch: 16 },  // Status Kelulusan
      { wch: 16 },  // Status Sertifikat
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Semua Peserta Dauroh");

    const safeFilename = `Master_Database_Peserta_Dauroh_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, safeFilename);
  };

  // Open Exam Management Modal
  const openExamManager = async (dauroh: any) => {
    setManagingExamDauroh(dauroh);
    setExamTitle(`Ujian Evaluasi: ${dauroh.title}`);
    setExamPassingGrade(dauroh.examPassingGrade || 60);
    setAiPromptTopic(dauroh.title);
    setExamLoading(true);

    try {
      const db = getDb();
      if (!db) return;

      // Load books from Bank Materi for exam generation reference
      const bSnap = await getDocs(collection(db, "books"));
      const booksList = bSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setBankBooks(booksList);

      const matchedBook = booksList.find((b: any) =>
        (b.subject || "").toLowerCase().includes("dauroh") ||
        (b.title || "").toLowerCase().includes((dauroh.title || "").toLowerCase())
      );
      let initialBookId = "";
      if (matchedBook) {
        initialBookId = matchedBook.id;
        setSelectedBookId(matchedBook.id);
        setAiSourceMode("bank");
      } else if (booksList.length > 0) {
        initialBookId = booksList[0].id;
        setSelectedBookId(booksList[0].id);
        setAiSourceMode("bank");
      } else {
        setSelectedBookId("");
        setAiSourceMode("desc");
      }
      setAiPromptTopic("");
      if (initialBookId) {
        detectPagesForBook(initialBookId);
      } else {
        setDetectedPages(null);
        setAiStartPage("");
        setAiEndPage("");
      }

      const examSnap = await getDoc(doc(db, "dauroh_exams", dauroh.id));
      if (examSnap.exists()) {
        const data = examSnap.data();
        setExamTitle(data.title || `Ujian Evaluasi: ${dauroh.title}`);
        setExamPassingGrade(data.passingGrade ?? 60);
        if (data.questionLimit && typeof data.questionLimit === "number") {
          if ([10, 20, 40].includes(data.questionLimit)) {
            setExamQuestionLimit(data.questionLimit);
          } else {
            setExamQuestionLimit("custom");
            setCustomExamLimit(data.questionLimit);
          }
        } else {
          setExamQuestionLimit("all");
        }

        const rawQs = data.questions || [];
        const loadedQuestions = rawQs.map((q: any) => {
          const isArabic = q.language === "ar" || isArabicText(q.question) || (q.options || []).some((o: string) => isArabicText(o));
          const isTf = q.type === "tf" || (Array.isArray(q.options) && q.options.length === 2 && (
            q.options[0]?.toLowerCase() === "benar" ||
            q.options[0] === "صحيح" ||
            q.options[1]?.toLowerCase() === "salah" ||
            q.options[1] === "خطأ"
          ));
          return {
            ...q,
            type: isTf ? "tf" : "mc",
            language: q.language || (isArabic ? "ar" : "id"),
            options: q.options || (isTf ? (isArabic ? ["صحيح", "خطأ"] : ["Benar", "Salah"]) : ["", "", ""]),
            correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0
          };
        });
        setExamQuestions(loadedQuestions);
        if (loadedQuestions.length > 0) {
          const tfCount = loadedQuestions.filter((q: any) => q.type === "tf").length;
          setQuizFormat(tfCount >= loadedQuestions.length / 2 ? "tf" : "mc");
          const arCount = loadedQuestions.filter((q: any) => q.language === "ar").length;
          setQuizLanguage(arCount > loadedQuestions.length / 2 ? "ar" : "id");
        } else {
          setQuizFormat("tf");
          setQuizLanguage("id");
        }
      } else {
        setExamQuestions([]);
        setExamQuestionLimit("all");
        setQuizFormat("tf");
        setQuizLanguage("id");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setExamLoading(false);
    }
  };

  // AI Exam Generator
  const handleGenerateAiQuestions = async () => {
    if (!managingExamDauroh) return;
    const db = getDb();
    if (!db) return;

    let material = "";
    let materialSubject = "Dauroh Ilmiah";

    if (aiSourceMode === "bank") {
      if (!selectedBookId) {
        alert("Harap pilih kitab atau modul dauroh dari Bank Materi terlebih dahulu.");
        return;
      }
      if (isMuqorrorBookId(selectedBookId)) {
        const asset = getMuqorrorById(selectedBookId);
        if (asset) {
          materialSubject = `${asset.subject} - ${asset.title}`;
        }
      } else {
        const bMeta = bankBooks.find((b: any) => b.id === selectedBookId);
        if (bMeta?.subject) materialSubject = bMeta.subject;
        if (bMeta?.title) materialSubject += ` - ${bMeta.title}`;

        try {
          const docSnap = await getDoc(doc(db, "books_content", selectedBookId));
          if (docSnap.exists()) {
            const bData = docSnap.data();
            material = bData.chunks && Array.isArray(bData.chunks) ? bData.chunks.join("") : bData.content || "";
          }
        } catch (err) {
          console.warn("Gagal memuat teks Bank Materi di klien, server akan membaca langsung:", err);
        }
      }
    } else {
      material = (managingExamDauroh.description || "") + (aiPromptTopic ? "\n" + aiPromptTopic : "");
      if (!material.trim()) {
        alert("Deskripsi acara atau tema dauroh kosong.");
        return;
      }
    }

    const targetCount = Math.min(
      Math.max(aiQuestionCount === "custom" ? Number(customAiCount) || 10 : Number(aiQuestionCount) || 10, 1),
      50
    );

    setAiGenerating(true);
    try {
      // Split into batches of at most 20 questions for lightning-fast sub-4s responses
      const BATCH_SIZE = 20;
      const batches: number[] = [];
      let remaining = targetCount;
      while (remaining > 0) {
        const take = Math.min(remaining, BATCH_SIZE);
        batches.push(take);
        remaining -= take;
      }

      const accumulatedQuestions: any[] = [];
      for (let i = 0; i < batches.length; i++) {
        const count = batches[i];

        // Intelligent page distribution across batches to guarantee full-book coverage:
        let batchStartPage = aiStartPage ? parseInt(aiStartPage, 10) : undefined;
        let batchEndPage = aiEndPage ? parseInt(aiEndPage, 10) : undefined;

        if (batches.length > 1 && batchStartPage && batchEndPage && batchEndPage > batchStartPage) {
          const totalP = batchEndPage - batchStartPage + 1;
          const pPerBatch = Math.ceil(totalP / batches.length);
          const s = batchStartPage + i * pPerBatch;
          const e = Math.min(batchEndPage, s + pPerBatch - 1);
          batchStartPage = s;
          batchEndPage = Math.max(s, e);
        }

        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookId: aiSourceMode === "bank" ? selectedBookId : undefined,
            text: material,
            subject: materialSubject,
            topic: aiPromptTopic.trim(),
            startPage: batchStartPage,
            endPage: batchEndPage,
            numQuestions: count,
            quizType: quizFormat,
            language: quizLanguage,
            batchIndex: i,
            totalBatches: batches.length,
            existingQuestions: accumulatedQuestions.map(q => q.question)
          })
        });

        if (!res.ok) {
          let errMsg = `Error ${res.status}`;
          try {
            const errData = await res.json();
            if (errData.error) errMsg = errData.error;
          } catch {
            if (res.status === 504) {
              errMsg = "Server timeout (504). Beban AI sedang padat, silakan coba sesaat lagi.";
            } else {
              errMsg = `Server error (${res.status}). Silakan coba sesaat lagi.`;
            }
          }
          throw new Error(errMsg);
        }

        const data = await res.json();

        const generated = (data.questions || []).map((q: any, idx: number) => {
          const isTf = q.type === "tf" || quizFormat === "tf";
          if (isTf) {
            const rawAns = String(q.answer ?? "").trim().toLowerCase();
            const isTrue =
              typeof q.answer === "boolean"
                ? q.answer
                : rawAns === "true" ||
                  rawAns === "benar" ||
                  rawAns === "صحيح" ||
                  rawAns === "صح" ||
                  rawAns === "1";

            return {
              id: `q_${Date.now()}_${accumulatedQuestions.length + idx}`,
              type: "tf",
              question: q.question,
              options: quizLanguage === "ar" ? ["صحيح", "خطأ"] : ["Benar", "Salah"],
              correctIndex: isTrue ? 0 : 1,
              explanation: q.explanation || "",
              language: quizLanguage
            };
          } else {
            let opts = Array.isArray(q.options) && q.options.length > 0
              ? q.options
              : (quizLanguage === "ar" ? ["الخيار أ", "الخيار ب", "الخيار ج"] : ["Pilihan A", "Pilihan B", "Pilihan C"]);

            let cIdx = 0;
            if (typeof q.correctIndex === "number") {
              cIdx = q.correctIndex;
            } else if (typeof q.answer === "string") {
              const letter = q.answer.trim().toUpperCase();
              if (letter === "A" || letter === "أ" || letter === "1" || letter === "١") cIdx = 0;
              else if (letter === "B" || letter === "ب" || letter === "2" || letter === "٢") cIdx = 1;
              else if (letter === "C" || letter === "ج" || letter === "3" || letter === "٣") cIdx = 2;
              else if (letter === "D" || letter === "د" || letter === "4" || letter === "٤") cIdx = 3;
            }

            return {
              id: `q_${Date.now()}_${accumulatedQuestions.length + idx}`,
              type: "mc",
              question: q.question,
              options: opts,
              correctIndex: cIdx,
              explanation: q.explanation || "",
              language: quizLanguage
            };
          }
        });

        accumulatedQuestions.push(...generated);
      }

      setExamQuestions(prev => [...prev, ...accumulatedQuestions]);
      alert(`Alhamdulillah, berhasil menambahkan ${accumulatedQuestions.length} butir soal ${quizFormat === "tf" ? "Benar/Salah" : "Pilihan Ganda"} (${quizLanguage === "ar" ? "Bahasa Arab" : "Bahasa Indonesia"}) dari AI!`);
    } catch (err: any) {
      alert("Error generate AI: " + err.message);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAddManualQuestion = () => {
    if (quizFormat === "tf") {
      setExamQuestions(prev => [
        ...prev,
        {
          id: `q_${Date.now()}_${prev.length}`,
          type: "tf",
          question: "",
          options: quizLanguage === "ar" ? ["صحيح", "خطأ"] : ["Benar", "Salah"],
          correctIndex: 0,
          language: quizLanguage
        }
      ]);
    } else {
      setExamQuestions(prev => [
        ...prev,
        {
          id: `q_${Date.now()}_${prev.length}`,
          type: "mc",
          question: "",
          options: ["", "", ""],
          correctIndex: 0,
          language: quizLanguage
        }
      ]);
    }
  };

  const handleSaveExam = async () => {
    if (!managingExamDauroh) return;
    if (examQuestions.length === 0) {
      alert("Harap buat minimal 1 soal sebelum menyimpan ujian.");
      return;
    }

    // Validate that questions and options are filled
    for (let i = 0; i < examQuestions.length; i++) {
      const q = examQuestions[i];
      if (!q.question.trim()) {
        alert(`Pertanyaan nomor ${i + 1} masih kosong.`);
        return;
      }
      if (!q.options || q.options.some((o: string) => !o.trim())) {
        alert(`Semua opsi pilihan ganda pada soal nomor ${i + 1} wajib diisi.`);
        return;
      }
    }

    setExamLoading(true);
    try {
      const db = getDb();
      if (!db) return;

      const finalLimit = examQuestionLimit === "custom"
        ? (Number(customExamLimit) || null)
        : (examQuestionLimit === "all" ? null : Number(examQuestionLimit));

      // 1. Save to dauroh_exams
      await setDoc(doc(db, "dauroh_exams", managingExamDauroh.id), {
        daurohId: managingExamDauroh.id,
        title: examTitle,
        passingGrade: Number(examPassingGrade),
        questionLimit: finalLimit,
        questions: examQuestions,
        updatedAt: Date.now()
      });

      // 2. Mark dauroh as having exam
      await updateDoc(doc(db, "dauroh", managingExamDauroh.id), {
        hasExam: true,
        examPassingGrade: Number(examPassingGrade),
        examQuestionsCount: finalLimit || examQuestions.length
      });

      alert("Ujian Evaluasi Dauroh berhasil disimpan dan siap diakses peserta!");
      setManagingExamDauroh(null);
      fetchData();
    } catch (err: any) {
      console.error(err);
      alert("Gagal menyimpan ujian: " + err.message);
    } finally {
      setExamLoading(false);
    }
  };

  const testGenerateCertificate = (dauroh: any) => {
    try {
      generateDaurohCertificate({
        participantName: "NAMA PESERTA CONTOH",
        daurohTitle: dauroh.title,
        daurohDate: dauroh.date,
        score: 95,
        certificateNumber: `CONTOH-SAHIL-${Date.now().toString(36).toUpperCase()}`,
        certificateTemplateUrl: dauroh.certificateTemplateUrl
      });
    } catch (e) {
      console.error(e);
      alert("Error saat membuat PDF.");
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex items-center gap-3 mb-6 bg-m3-surface p-6 rounded-2xl border border-m3-outline transition-colors">
        <div className="bg-mti-navy p-3 rounded-xl text-white">
          <Megaphone className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-m3-onSurface">Kajian &amp; Dauroh</h1>
          <p className="text-m3-onSurfaceVariant text-xs sm:text-sm font-medium">
            Event dauroh, pamflet poster, pendaftaran peserta, ujian evaluasi materi, dan e-sertifikat.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Kolom Form Input (Buat Baru) */}
        <div className="lg:col-span-1">
          <div className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden transition-colors">
            <div className="bg-m3-surfaceLow p-4 border-b border-m3-outline">
              <h2 className="font-bold text-m3-onSurface flex items-center gap-2">
                <Plus className="w-5 h-5 text-m3-primary" /> Buat Dauroh Baru
              </h2>
            </div>
            
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-m3-onSurface">Judul Dauroh</label>
                <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:ring-2 focus:ring-m3-primary text-base sm:text-sm" placeholder="Contoh: Daurah Syarh Kitab Tauhid" />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-m3-onSurface">Tanggal Pelaksanaan</label>
                <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface outline-none focus:ring-2 focus:ring-m3-primary text-base sm:text-sm" />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-m3-onSurface">Kuota Peserta</label>
                <input required type="number" min="1" value={quota} onChange={(e) => setQuota(Number(e.target.value))} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface outline-none focus:ring-2 focus:ring-m3-primary text-base sm:text-sm tabular-nums" />
              </div>

              {/* Upload Poster Pamflet Acara */}
              <div className="space-y-2 p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                <label className="text-sm font-semibold text-m3-onSurface flex items-center justify-between gap-2 flex-wrap">
                  <span>Poster / Pamflet Acara</span>
                  <span className="text-xs font-medium text-m3-secondary tabular-nums">Rasio 4:5 Portrait (1080x1350 px)</span>
                </label>

                <div>
                  <label className="flex items-center justify-center gap-2 w-full p-3 bg-m3-surface border border-dashed border-m3-primary rounded-xl text-xs font-semibold text-m3-primary hover:bg-m3-primaryContainer/40 cursor-pointer transition-colors">
                    <ImageIcon className="w-4 h-4" />
                    <span>Upload Poster dari Laptop / HP (JPG/PNG)</span>
                    <input type="file" accept="image/*" onChange={handlePosterUpload} className="hidden" />
                  </label>
                </div>

                <div className="flex items-center gap-2 my-1">
                  <div className="h-px bg-m3-outline flex-1"></div>
                  <span className="text-xs text-m3-onSurfaceVariant font-medium">Atau Tempel Link</span>
                  <div className="h-px bg-m3-outline flex-1"></div>
                </div>

                <input
                  type="text"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(convertGoogleDriveUrl(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface placeholder:text-m3-onSurfaceVariant text-base sm:text-xs outline-none focus:ring-2 focus:ring-m3-primary font-mono"
                  placeholder="https://... atau link Google Drive"
                />

                {posterUrl && (
                  <div className="mt-2 pt-2 border-t border-m3-outline">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-semibold text-m3-onSurfaceVariant">Pratinjau Poster (4:5):</span>
                      <button type="button" onClick={() => setPosterUrl("")} className="text-xs font-semibold text-m3-error hover:underline cursor-pointer">Hapus</button>
                    </div>
                    <div className="relative rounded-xl overflow-hidden border border-m3-outline min-h-[200px] max-h-72 mx-auto bg-mti-navy flex items-center justify-center">
                      <img src={posterUrl} alt="Preview Poster" className="max-h-72 w-auto max-w-full object-contain p-2 rounded-xl" />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-m3-onSurface">Link YouTube Rekaman / Live</label>
                <input type="url" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:ring-2 focus:ring-m3-primary text-base sm:text-sm" placeholder="https://youtube.com/..." />
              </div>

              {/* Opsi Sediakan E-Sertifikat (Opsional) */}
              <div className="p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-3">
                <div 
                  className="flex items-center justify-between cursor-pointer select-none"
                  onClick={() => setHasCertificate(!hasCertificate)}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                      hasCertificate ? "bg-m3-tertiaryContainer text-m3-onTertiaryContainer" : "bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline"
                    }`}>
                      <Award className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-m3-onSurface block">
                        Sediakan E-Sertifikat
                      </span>
                      <span className="text-xs text-m3-onSurfaceVariant">
                        {hasCertificate ? "Peserta berhak mengklaim e-sertifikat resmi" : "Nonaktif / Tanpa sertifikat (opsional)"}
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={hasCertificate}
                    onChange={(e) => setHasCertificate(e.target.checked)}
                    className="w-4 h-4 accent-m3-tertiary rounded cursor-pointer"
                  />
                </div>

                {hasCertificate && (
                  <div className="pt-2.5 border-t border-m3-outline space-y-2">
                    <label className="text-xs font-semibold text-m3-onSurface flex items-center justify-between">
                      <span>Template Desain Sertifikat</span>
                      <span className="text-xs font-normal text-m3-onSurfaceVariant">Rasio 4:3 (Landscape)</span>
                    </label>

                    <div>
                      <label className="flex items-center justify-center gap-2 w-full p-2.5 bg-m3-surface border border-dashed border-m3-primary rounded-xl text-xs font-semibold text-m3-primary hover:bg-m3-primaryContainer/40 cursor-pointer transition-colors">
                        <ImageIcon className="w-4 h-4" />
                        <span>Upload Template Sertifikat (JPG/PNG)</span>
                        <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                      </label>
                    </div>

                    <div className="flex items-center gap-2 my-1">
                      <div className="h-px bg-m3-outline flex-1"></div>
                      <span className="text-xs text-m3-onSurfaceVariant font-medium">Atau Tempel Link</span>
                      <div className="h-px bg-m3-outline flex-1"></div>
                    </div>

                    <input
                      type="text"
                      value={certificateTemplateUrl}
                      onChange={(e) => handleCertificateUrlChange(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surface text-m3-onSurface placeholder:text-m3-onSurfaceVariant text-base sm:text-xs outline-none focus:ring-2 focus:ring-m3-primary font-mono"
                      placeholder="https://... atau link Google Drive"
                    />

                    {certificateTemplateUrl && (
                      <div className="mt-2 pt-2 border-t border-m3-outline">
                        <span className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">Preview Template:</span>
                        <div className="relative rounded-lg overflow-hidden border border-m3-outline aspect-[4/3] max-h-36 bg-m3-surface flex items-center justify-center">
                          <img src={certificateTemplateUrl} alt="Preview Template" className="w-full h-full object-contain" />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-m3-onSurface flex items-center justify-between gap-2 flex-wrap">
                  <span className="flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-m3-secondary" /> Link Grup WhatsApp Dauroh (Opsional)
                  </span>
                  <span className="text-xs text-m3-onSurfaceVariant font-normal">Komunitas / Broadcast</span>
                </label>
                <input
                  type="url"
                  value={whatsappGroupUrl}
                  onChange={(e) => setWhatsappGroupUrl(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:ring-2 focus:ring-m3-primary text-base sm:text-xs font-mono"
                  placeholder="https://chat.whatsapp.com/..."
                />
                <p className="text-xs text-m3-onSurfaceVariant">
                  Tautan ini akan langsung muncul bagi peserta setelah menyelesaikan evaluasi untuk bergabung ke grup kajian berikutnya.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-m3-onSurface">Deskripsi / Rincian Acara</label>
                <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface placeholder:text-m3-onSurfaceVariant outline-none focus:ring-2 focus:ring-m3-primary text-base sm:text-sm" placeholder="Tuliskan info lengkap (Pemateri, Waktu, Lokasi, Google Maps, dll)..." />
              </div>

              <button type="submit" disabled={loading} className="w-full bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors mt-2 cursor-pointer disabled:opacity-50">
                {loading ? "Menyimpan..." : "Buat Dauroh"}
              </button>
            </form>
          </div>
        </div>

        {/* Kolom Daftar Arsip Dauroh */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-m3-surface rounded-2xl border border-m3-outline overflow-hidden transition-colors">
            <div className="bg-m3-surfaceLow p-4 border-b border-m3-outline flex justify-between items-center gap-2 flex-wrap">
              <h2 className="font-bold text-m3-onSurface flex items-center gap-2 tabular-nums">
                <Calendar className="w-5 h-5 text-m3-primary" /> Daftar Dauroh ({daurohs.length})
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                {registrations.length > 0 && (
                  <button
                    type="button"
                    onClick={exportAllParticipantsToExcel}
                    className="px-3 py-1.5 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                    title="Export Seluruh Database Kontak Peserta dari Semua Dauroh ke Excel"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Export Semua Peserta ({registrations.length})
                  </button>
                )}
                <a href="/dauroh" target="_blank" className="text-xs font-semibold text-m3-primary hover:underline flex items-center gap-1">
                  Lihat Halaman Publik <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            
            <div className="divide-y divide-m3-outline">
              {loading && daurohs.length === 0 ? (
                <div className="p-8 text-center text-m3-onSurfaceVariant">Memuat data dauroh...</div>
              ) : daurohs.length === 0 ? (
                <div className="p-8 text-center text-m3-onSurfaceVariant">Belum ada Dauroh yang dibuat.</div>
              ) : (
                daurohs.sort((a, b) => b.createdAt - a.createdAt).map(d => {
                  const regCount = registrations.filter(r => r.daurohId === d.id).length;
                  return (
                    <div key={d.id} className="p-5 hover:bg-m3-surfaceLow/60 transition-colors">
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-3">
                        <div className="flex items-start gap-3">
                          {d.posterUrl ? (
                            <img src={d.posterUrl} alt="Poster" className="w-14 h-[70px] aspect-[4/5] object-cover rounded-xl border border-m3-outline shrink-0" />
                          ) : (
                            <div className="w-14 h-[70px] aspect-[4/5] bg-m3-surfaceLow rounded-xl border border-dashed border-m3-outline flex items-center justify-center text-m3-onSurfaceVariant shrink-0">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="font-bold text-base text-m3-onSurface">{d.title}</h3>
                              {d.hasExam ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-secondaryContainer text-m3-onSecondaryContainer tabular-nums">
                                  <FileQuestion className="w-3 h-3" /> Ujian Aktif (KKM: {d.examPassingGrade || 60})
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                                  Tanpa Ujian
                                </span>
                              )}
                              {d.hasCertificate ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                  <Award className="w-3 h-3" /> E-Sertifikat Aktif
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline">
                                  Tanpa Sertifikat
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-m3-onSurfaceVariant flex-wrap tabular-nums">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" /> 
                                {new Date(d.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="w-3.5 h-3.5" /> Pendaftar: {regCount} / {d.quota}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Tombol Aksi */}
                        <div className="flex items-center gap-1.5 flex-wrap self-end sm:self-start">
                          <button 
                            type="button"
                            onClick={() => openExamManager(d)} 
                            className="px-2.5 py-1.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer text-xs font-semibold rounded-lg hover:bg-m3-secondaryContainer/80 transition-colors flex items-center gap-1 cursor-pointer"
                            title="Atur Soal & Kuis Ujian Dauroh"
                          >
                            <FileQuestion className="w-3.5 h-3.5" /> Atur Ujian
                          </button>
                          <button 
                            type="button"
                            onClick={() => setEditingDauroh({ ...d })}
                            aria-label="Edit Dauroh"
                            className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary hover:bg-m3-primaryContainer/50 rounded-lg transition-colors border border-m3-outline cursor-pointer"
                            title="Edit Dauroh & Upload Poster"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            type="button"
                            onClick={() => setViewingDauroh(viewingDauroh === d.id ? null : d.id)} 
                            className="px-2.5 py-1.5 bg-m3-primaryContainer text-m3-onPrimaryContainer text-xs font-semibold rounded-lg hover:bg-m3-primaryContainer/80 transition-colors cursor-pointer tabular-nums"
                          >
                            Peserta ({regCount})
                          </button>
                          {regCount > 0 && (
                            <button 
                              type="button"
                              onClick={() => exportDaurohParticipantsToExcel(d)}
                              className="px-2 py-1.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer hover:bg-m3-secondaryContainer/80 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                              title="Download Excel Peserta Dauroh ini"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                            </button>
                          )}
                          {d.hasCertificate && (
                            <button 
                              type="button"
                              onClick={() => testGenerateCertificate(d)} 
                              aria-label="Test Template Sertifikat"
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-secondary hover:bg-m3-secondaryContainer/50 rounded-lg transition-colors cursor-pointer" 
                              title="Test Template Sertifikat"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          )}
                          <button 
                            type="button"
                            onClick={() => handleDelete(d.id)} 
                            aria-label="Hapus Dauroh"
                            className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error hover:bg-m3-errorContainer/50 rounded-lg transition-colors cursor-pointer" 
                            title="Hapus Dauroh"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      {/* Tampilan Pendaftar jika di-expand */}
                      {viewingDauroh === d.id && (
                        <div className="mt-4 bg-m3-surfaceLow rounded-xl p-4 border border-m3-outline">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-m3-outline">
                            <div>
                              <h4 className="text-sm font-bold text-m3-onSurface flex items-center gap-1.5 tabular-nums">
                                <Users className="w-4 h-4 text-m3-primary" />
                                Daftar Peserta ({regCount})
                              </h4>
                              <p className="text-xs text-m3-onSurfaceVariant">
                                Database kontak peserta untuk broadcast dan undangan grup WhatsApp.
                              </p>
                            </div>

                            {regCount > 0 && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleCopyAllPhones(d.id)}
                                  className="px-3 py-1.5 bg-m3-surface text-m3-onSurface text-xs font-semibold rounded-xl border border-m3-outline hover:bg-m3-outline/25 flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                                  title="Salin semua nomor WhatsApp peserta untuk dimasukkan ke grup WhatsApp"
                                >
                                  {copiedDaurohId === d.id ? (
                                    <>
                                      <CheckCheck className="w-3.5 h-3.5 text-m3-secondary" />
                                      Tersalin
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5 text-m3-primary" />
                                      Salin No. WA ({regCount})
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => exportDaurohParticipantsToExcel(d)}
                                  className="px-3 py-1.5 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                                  title="Download seluruh database peserta ke dalam format Excel (.xlsx)"
                                >
                                  <FileSpreadsheet className="w-3.5 h-3.5" />
                                  Download Excel (.xlsx)
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="max-h-72 overflow-y-auto">
                            {regCount === 0 ? (
                              <p className="text-xs text-m3-onSurfaceVariant italic py-2">Belum ada pendaftar.</p>
                            ) : (
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="border-b border-m3-outline text-m3-onSurfaceVariant">
                                    <th className="pb-2 font-semibold">Peserta</th>
                                    <th className="pb-2 font-semibold">Kontak WA</th>
                                    <th className="pb-2 font-semibold">Role</th>
                                    <th className="pb-2 font-semibold">Hasil Ujian</th>
                                    <th className="pb-2 font-semibold">Sertifikat</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {registrations.filter(r => r.daurohId === d.id).map(r => {
                                    const phone = normalizePhone(r.whatsapp);
                                    return (
                                      <tr key={r.id} className="border-b border-m3-outline/60 hover:bg-m3-surface transition-colors">
                                        <td className="py-2.5 font-medium text-m3-onSurface">
                                          {r.name}
                                        </td>
                                        <td className="py-2.5">
                                          <div className="flex items-center gap-2">
                                            <span className="font-mono tabular-nums text-m3-onSurface font-medium">{phone.format08 || r.whatsapp}</span>
                                            {phone.format62 && (
                                              <a
                                                href={phone.waLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-m3-secondary hover:underline font-semibold flex items-center gap-0.5"
                                                title="Chat via WhatsApp"
                                              >
                                                <MessageCircle className="w-3 h-3" /> Chat
                                              </a>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 capitalize text-m3-onSurfaceVariant">{r.role}</td>
                                        <td className="py-2.5 tabular-nums">
                                          {r.examScore !== undefined ? (
                                            <span className={`font-semibold ${r.examPassed ? 'text-m3-secondary' : 'text-m3-tertiary'}`}>
                                              {r.examScore} ({r.examPassed ? 'Lulus' : 'Remidi'})
                                            </span>
                                          ) : (
                                            <span className="text-m3-onSurfaceVariant">Belum Ujian</span>
                                          )}
                                        </td>
                                        <td className="py-2.5">
                                          {d.hasCertificate ? (
                                            r.isYoutubePledged || r.examPassed ? (
                                              <span className="text-m3-secondary font-semibold">Siap Klaim</span>
                                            ) : (
                                              <span className="text-m3-onSurfaceVariant">Terkunci</span>
                                            )
                                          ) : (
                                            <span className="text-m3-onSurfaceVariant italic">Tidak ada</span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Modal Edit Dauroh */}
      {editingDauroh && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dauroh-edit-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface max-w-xl w-full rounded-2xl p-6 shadow-m3-3 border border-m3-outline max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-m3-outline mb-4">
              <h3 id="dauroh-edit-modal-title" className="font-bold text-lg text-m3-onSurface flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-m3-primary" /> Edit Dauroh &amp; Poster
              </h3>
              <button type="button" aria-label="Tutup modal edit dauroh" onClick={() => setEditingDauroh(null)} className="text-m3-onSurfaceVariant hover:text-m3-onSurface p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateDauroh} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-m3-onSurface block mb-1">Judul Dauroh</label>
                <input required type="text" value={editingDauroh.title} onChange={(e) => setEditingDauroh({ ...editingDauroh, title: e.target.value })} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-sm outline-none focus:ring-2 focus:ring-m3-primary" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurface block mb-1">Tanggal</label>
                  <input required type="date" value={editingDauroh.date} onChange={(e) => setEditingDauroh({ ...editingDauroh, date: e.target.value })} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-sm outline-none focus:ring-2 focus:ring-m3-primary" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-m3-onSurface block mb-1">Kuota</label>
                  <input required type="number" min="1" value={editingDauroh.quota} onChange={(e) => setEditingDauroh({ ...editingDauroh, quota: Number(e.target.value) })} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-sm tabular-nums outline-none focus:ring-2 focus:ring-m3-primary" />
                </div>
              </div>

              {/* Upload Poster di Edit Modal */}
              <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2">
                <label className="text-xs font-semibold text-m3-onSurface block">
                  Poster Pamflet Acara <span className="text-xs text-m3-secondary font-medium">(Rasio 4:5 Portrait / 1080x1350 px)</span>
                </label>
                <label className="flex items-center justify-center gap-2 w-full p-2.5 bg-m3-surface border border-dashed border-m3-primary rounded-xl text-xs font-semibold text-m3-primary cursor-pointer hover:bg-m3-primaryContainer/40 transition-colors">
                  <ImageIcon className="w-4 h-4" />
                  <span>Pilih Gambar Poster Baru dari Komputer</span>
                  <input type="file" accept="image/*" onChange={handleEditPosterUpload} className="hidden" />
                </label>
                <input
                  type="text"
                  value={editingDauroh.posterUrl || ""}
                  onChange={(e) => setEditingDauroh({ ...editingDauroh, posterUrl: convertGoogleDriveUrl(e.target.value) })}
                  placeholder="Atau link Google Drive / URL Poster"
                  className="w-full p-2 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface font-mono outline-none focus:ring-2 focus:ring-m3-primary"
                />
                {editingDauroh.posterUrl && (
                  <div className="mt-2 text-center">
                    <span className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">Pratinjau:</span>
                    <div className="relative rounded-xl overflow-hidden border border-m3-outline min-h-[180px] max-h-64 mx-auto bg-mti-navy flex items-center justify-center">
                      <img src={editingDauroh.posterUrl} alt="Poster" className="max-h-64 w-auto max-w-full object-contain p-2 rounded-xl" />
                    </div>
                  </div>
                )}
              </div>

              {/* Opsi Sediakan E-Sertifikat di Edit Modal */}
              <div className="p-3 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-2.5">
                <div 
                  className="flex items-center justify-between cursor-pointer select-none"
                  onClick={() => setEditingDauroh({ ...editingDauroh, hasCertificate: !editingDauroh.hasCertificate })}
                >
                  <div className="flex items-center gap-2">
                    <Award className={`w-4 h-4 ${editingDauroh.hasCertificate ? "text-m3-tertiary" : "text-m3-onSurfaceVariant"}`} />
                    <div>
                      <span className="text-xs font-semibold text-m3-onSurface block">Sediakan E-Sertifikat</span>
                      <span className="text-xs text-m3-onSurfaceVariant">
                        {editingDauroh.hasCertificate ? "Sertifikat aktif untuk dauroh ini" : "Nonaktif / Tanpa sertifikat (opsional)"}
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!editingDauroh.hasCertificate}
                    onChange={(e) => setEditingDauroh({ ...editingDauroh, hasCertificate: e.target.checked })}
                    className="w-4 h-4 accent-m3-tertiary rounded cursor-pointer"
                  />
                </div>

                {editingDauroh.hasCertificate && (
                  <div className="pt-2 border-t border-m3-outline space-y-2">
                    <label className="text-xs font-semibold text-m3-onSurface block">Template Sertifikat</label>
                    <label className="flex items-center justify-center gap-2 w-full p-2.5 bg-m3-surface border border-dashed border-m3-primary rounded-xl text-xs font-semibold text-m3-primary cursor-pointer hover:bg-m3-primaryContainer/40 transition-colors">
                      <ImageIcon className="w-4 h-4" />
                      <span>Upload Template Sertifikat Baru</span>
                      <input type="file" accept="image/*" onChange={handleEditCertUpload} className="hidden" />
                    </label>
                    <input
                      type="text"
                      value={editingDauroh.certificateTemplateUrl || ""}
                      onChange={(e) => setEditingDauroh({ ...editingDauroh, certificateTemplateUrl: convertGoogleDriveUrl(e.target.value) })}
                      placeholder="Atau link Google Drive / URL Template"
                      className="w-full p-2 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface font-mono outline-none focus:ring-2 focus:ring-m3-primary"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-m3-onSurface block mb-1">Link YouTube Rekaman / Live</label>
                <input type="url" value={editingDauroh.youtubeUrl || ""} onChange={(e) => setEditingDauroh({ ...editingDauroh, youtubeUrl: e.target.value })} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-sm outline-none focus:ring-2 focus:ring-m3-primary" placeholder="https://youtube.com/..." />
              </div>

              <div>
                <label className="text-xs font-semibold text-m3-onSurface block mb-1">Link Grup WhatsApp Dauroh (Opsional)</label>
                <input
                  type="url"
                  value={editingDauroh.whatsappGroupUrl || ""}
                  onChange={(e) => setEditingDauroh({ ...editingDauroh, whatsappGroupUrl: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-xs font-mono outline-none focus:ring-2 focus:ring-m3-primary"
                  placeholder="https://chat.whatsapp.com/..."
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-m3-onSurface block mb-1">Deskripsi / Info Acara</label>
                <textarea rows={4} value={editingDauroh.description || ""} onChange={(e) => setEditingDauroh({ ...editingDauroh, description: e.target.value })} className="w-full p-2.5 rounded-xl border border-m3-outline bg-m3-surfaceLow text-m3-onSurface text-base sm:text-sm outline-none focus:ring-2 focus:ring-m3-primary" />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingDauroh(null)} className="flex-1 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline font-semibold rounded-xl text-sm cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-sm cursor-pointer disabled:opacity-50">
                  {loading ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kelola Ujian Dauroh */}
      {managingExamDauroh && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dauroh-exam-modal-title"
          className="fixed inset-0 z-50 bg-m3-background/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-m3-surface max-w-3xl w-full rounded-2xl p-6 shadow-m3-3 border border-m3-outline max-h-[92vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-m3-outline mb-4">
              <div>
                <h3 id="dauroh-exam-modal-title" className="font-bold text-lg text-m3-onSurface flex items-center gap-2">
                  <FileQuestion className="w-5 h-5 text-m3-secondary" /> Atur Ujian Evaluasi Dauroh
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant">{managingExamDauroh.title}</p>
              </div>
              <button type="button" aria-label="Tutup modal ujian dauroh" onClick={() => setManagingExamDauroh(null)} className="text-m3-onSurfaceVariant hover:text-m3-onSurface p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-5 pr-1">
              {/* Box AI Generator */}
              <div className="p-4 bg-m3-primaryContainer/40 rounded-2xl border border-m3-primary/25">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-m3-primary" />
                    <h4 className="text-xs font-bold text-m3-onSurface">
                      Buat Soal Evaluasi dengan AI (Gemini)
                    </h4>
                  </div>
                  <div className="flex items-center gap-1 bg-m3-surface p-0.5 rounded-lg border border-m3-outline text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setAiSourceMode("desc")}
                      className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                        aiSourceMode === "desc"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Deskripsi Acara
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiSourceMode("bank")}
                      className={`px-2.5 py-1 rounded transition-colors cursor-pointer flex items-center gap-1 tabular-nums ${
                        aiSourceMode === "bank"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      <span>Bank Materi ({bankBooks.length})</span>
                    </button>
                  </div>
                </div>

                <p className="text-xs text-m3-onSurfaceVariant mb-3">
                  {aiSourceMode === "bank"
                    ? "AI akan menganalisis isi kitab/materi dauroh dari Bank Materi untuk membuat soal evaluasi yang mendalam."
                    : "AI akan otomatis membaca ringkasan & tema kajian dauroh ini untuk membuat butir soal secara instan."}
                </p>

                {aiSourceMode === "bank" && (
                  <div className="mb-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-m3-onSurface block">
                        Pilih Kitab / Modul dari Bank Materi:
                      </label>
                      {detectingBookPages && (
                        <span className="text-xs text-m3-primary flex items-center gap-1 font-medium">
                          <RefreshCw className="w-3 h-3 animate-spin" /> Membaca halaman kitab...
                        </span>
                      )}
                      {!detectingBookPages && selectedBookId && (
                        <span className="text-xs text-m3-secondary font-medium flex items-center gap-1">
                          <Check className="w-3 h-3" /> Modul aktif terpilih
                        </span>
                      )}
                    </div>
                    <select
                      value={selectedBookId}
                      onChange={(e) => {
                        const bId = e.target.value;
                        setSelectedBookId(bId);
                        detectPagesForBook(bId);
                      }}
                      className="w-full p-2.5 text-base sm:text-xs border rounded-xl bg-m3-surface text-m3-onSurface outline-none font-semibold cursor-pointer border-m3-outline focus:ring-2 focus:ring-m3-primary"
                    >
                      <option value="">-- Pilih Buku / Modul Dauroh dari Bank Materi --</option>
                      <optgroup label="Kitab Muqorror MTI & SMA (16 Kitab Siap Pakai)">
                        {MUQORROR_CATALOG.map((asset) => (
                          <option key={asset.id} value={asset.id}>
                            {asset.title} (hlm. {asset.minPage}–{asset.maxPage})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Bank Materi Tersimpan">
                        {bankBooks.map((b: any) => (
                          <option key={b.id} value={b.id}>
                            {b.title} ({b.subject}) {b.fileSize ? `• ${(b.fileSize / 1024).toFixed(0)} KB` : ""}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    {/* Filter Batasan Halaman (Standar Portal Belajar SMA & MTI) */}
                    {selectedBookId && (
                      <div className="p-3 bg-m3-surface rounded-xl border border-m3-outline space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-m3-primary" />
                            <span className="text-xs font-bold text-m3-onSurface">
                              Batasan Halaman Kitab (Screening AI)
                            </span>
                          </div>
                          {detectedPages && (
                            <span className="text-xs font-medium px-2.5 py-0.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-full flex items-center gap-1 tabular-nums">
                              <Check className="w-3 h-3" /> Terdeteksi: Hal {detectedPages.min} s/d {detectedPages.max} ({detectedPages.count} Halaman)
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                              Halaman Awal
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={aiStartPage}
                              onChange={(e) => setAiStartPage(e.target.value)}
                              placeholder="Contoh: 1"
                              className="w-full p-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:ring-2 focus:ring-m3-primary tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-m3-onSurfaceVariant block mb-1">
                              Halaman Akhir
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={aiEndPage}
                              onChange={(e) => setAiEndPage(e.target.value)}
                              placeholder="Contoh: 35"
                              className="w-full p-2 bg-m3-surfaceLow border border-m3-outline rounded-xl text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:ring-2 focus:ring-m3-primary tabular-nums"
                            />
                          </div>
                        </div>

                        {/* Presets Cepat Halaman */}
                        {detectedPages && detectedPages.max > detectedPages.min && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-m3-outline">
                            <span className="text-xs font-semibold text-m3-onSurfaceVariant">Pilihan Cepat:</span>
                            <button
                              type="button"
                              onClick={() => {
                                setAiStartPage(String(detectedPages.min));
                                setAiEndPage(String(detectedPages.max));
                              }}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer transition-colors tabular-nums ${
                                aiStartPage === String(detectedPages.min) && aiEndPage === String(detectedPages.max)
                                  ? "bg-mti-navy text-white"
                                  : "bg-m3-surfaceLow text-m3-onSurface hover:bg-m3-outline/30 border border-m3-outline"
                              }`}
                            >
                              Seluruh Kitab ({detectedPages.min} - {detectedPages.max})
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAiStartPage(String(detectedPages.min));
                                setAiEndPage(String(Math.floor(detectedPages.min + (detectedPages.max - detectedPages.min) / 3)));
                              }}
                              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-m3-surfaceLow text-m3-onSurface hover:bg-m3-outline/30 border border-m3-outline cursor-pointer"
                            >
                              Bab Awal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const step = Math.floor((detectedPages.max - detectedPages.min) / 3);
                                setAiStartPage(String(detectedPages.min + step));
                                setAiEndPage(String(detectedPages.min + step * 2));
                              }}
                              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-m3-surfaceLow text-m3-onSurface hover:bg-m3-outline/30 border border-m3-outline cursor-pointer"
                            >
                              Bab Tengah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const step = Math.floor((detectedPages.max - detectedPages.min) / 3);
                                setAiStartPage(String(detectedPages.min + step * 2));
                                setAiEndPage(String(detectedPages.max));
                              }}
                              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-m3-surfaceLow text-m3-onSurface hover:bg-m3-outline/30 border border-m3-outline cursor-pointer"
                            >
                              Bab Akhir
                            </button>
                          </div>
                        )}

                        <div className="text-xs bg-m3-surfaceLow p-2 rounded-xl text-m3-onSurface flex flex-col sm:flex-row sm:items-center justify-between gap-1 border border-m3-outline">
                          <span className="truncate">
                            <strong>Kitab:</strong>{" "}
                            {isMuqorrorBookId(selectedBookId)
                              ? getMuqorrorById(selectedBookId)?.title || "Kitab Muqorror"
                              : bankBooks.find((b: any) => b.id === selectedBookId)?.title || "Kitab Terpilih"}
                          </span>
                          <span className="text-xs font-medium text-m3-secondary shrink-0">
                            Soal disebar proporsional ke seluruh bab
                          </span>
                        </div>
                        {isMuqorrorBookId(selectedBookId) && (() => {
                          const activeAsset = getMuqorrorById(selectedBookId);
                          if (!activeAsset) return null;
                          return (
                            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-m3-outline/60">
                              {activeAsset.quickSections.map((sec) => {
                                const isActiveSec =
                                  aiStartPage === String(sec.startPage) &&
                                  aiEndPage === String(sec.endPage);
                                return (
                                  <button
                                    key={`${activeAsset.id}-${sec.label}`}
                                    type="button"
                                    onClick={() => {
                                      setAiStartPage(String(sec.startPage));
                                      setAiEndPage(String(sec.endPage));
                                      setAiPromptTopic(sec.label);
                                    }}
                                    className={`text-xs font-medium px-2.5 py-1 rounded-lg border cursor-pointer transition-colors tabular-nums ${
                                      isActiveSec
                                        ? "bg-mti-navy text-white border-mti-navy"
                                        : "bg-m3-surfaceLow text-m3-onSurface border-m3-outline hover:bg-m3-primaryContainer"
                                    }`}
                                  >
                                    {sec.label} ({sec.startPage}–{sec.endPage})
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}

                {/* Format Soal & Bahasa Soal Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3 bg-m3-surface p-2.5 rounded-xl border border-m3-outline">
                  <div>
                    <label className="text-xs font-semibold text-m3-onSurface block mb-1">
                      Format Soal:
                    </label>
                    <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setQuizFormat("tf")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                          quizFormat === "tf"
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        <span>Benar / Salah</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${quizFormat === "tf" ? "bg-white/20 text-white" : "bg-m3-primaryContainer text-m3-onPrimaryContainer"}`}>Default</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuizFormat("mc")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                          quizFormat === "mc"
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        <span>Pilihan Ganda (ABC)</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-m3-onSurface block mb-1">
                      Bahasa Soal:
                    </label>
                    <div className="flex items-center gap-1 bg-m3-surfaceLow p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setQuizLanguage("id")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                          quizLanguage === "id"
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        <span>Indonesia</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${quizLanguage === "id" ? "bg-white/20 text-white" : "bg-m3-primaryContainer text-m3-onPrimaryContainer"}`}>Default</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuizLanguage("ar")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                          quizLanguage === "ar"
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        <span>Arab (<span className="font-arabic">العربية</span>)</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={aiPromptTopic}
                    onChange={(e) => setAiPromptTopic(e.target.value)}
                    placeholder={
                      aiSourceMode === "bank"
                        ? "(Opsional) Fokus bab tertentu dalam kitab... Kosongkan untuk seluruh isi teks"
                        : "Fokus tema atau bab bahasan..."
                    }
                    className="flex-1 p-2 text-base sm:text-xs border border-m3-outline rounded-xl bg-m3-surface text-m3-onSurface outline-none focus:ring-2 focus:ring-m3-primary font-medium"
                  />
                  
                  {/* Pilihan Cepat 10, 20, 40, Kustom */}
                  <div className="flex items-center gap-1 bg-m3-surface p-1 rounded-xl border border-m3-outline shrink-0">
                    {[10, 20, 40].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setAiQuestionCount(num)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                          aiQuestionCount === num
                            ? "bg-mti-navy text-white"
                            : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                        }`}
                      >
                        {num} Soal
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAiQuestionCount("custom")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        aiQuestionCount === "custom"
                          ? "bg-mti-navy text-white"
                          : "text-m3-onSurfaceVariant hover:text-m3-onSurface"
                      }`}
                    >
                      Kustom
                    </button>
                    {aiQuestionCount === "custom" && (
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={customAiCount}
                        onChange={(e) => setCustomAiCount(Math.min(50, Math.max(1, Number(e.target.value))))}
                        placeholder="1-50"
                        className="w-14 p-1 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surfaceLow text-m3-onSurface font-semibold text-center tabular-nums outline-none focus:ring-2 focus:ring-m3-primary"
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={aiGenerating}
                    onClick={handleGenerateAiQuestions}
                    className="px-4 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0 tabular-nums"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {aiGenerating ? "Membuat..." : `Generate ${aiQuestionCount === "custom" ? customAiCount : aiQuestionCount} Soal ${quizFormat === "tf" ? "Benar/Salah" : "ABC"}`}
                  </button>
                </div>
              </div>

              {/* Pengaturan KKM & Batas Soal Ujian Peserta */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-m3-surfaceLow p-4 rounded-xl border border-m3-outline">
                <div>
                  <label className="text-xs font-semibold text-m3-onSurface block mb-1">Judul Ujian</label>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    className="w-full p-2.5 text-base sm:text-xs bg-m3-surface text-m3-onSurface rounded-xl border border-m3-outline outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-m3-onSurface block mb-1">
                    Nilai KKM (Passing Grade)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={examPassingGrade}
                    onChange={(e) => setExamPassingGrade(Number(e.target.value))}
                    className="w-full p-2.5 text-base sm:text-xs bg-m3-surface text-m3-onSurface rounded-xl border border-m3-outline font-semibold tabular-nums outline-none focus:ring-2 focus:ring-m3-primary"
                  />
                  <span className="text-xs text-m3-onSurfaceVariant mt-0.5 block">Batas minimal nilai kelulusan e-sertifikat.</span>
                </div>
                <div>
                  <label className="text-xs font-semibold text-m3-onSurface block mb-1">
                    Batas Soal untuk Peserta
                  </label>
                  <div className="flex items-center gap-1 bg-m3-surface p-1 rounded-xl border border-m3-outline flex-wrap">
                    <button
                      type="button"
                      onClick={() => setExamQuestionLimit("all")}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                        examQuestionLimit === "all"
                          ? "bg-m3-secondary text-m3-onSecondary"
                          : "text-m3-onSurfaceVariant"
                      }`}
                    >
                      Semua ({examQuestions.length})
                    </button>
                    {[10, 20, 40].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setExamQuestionLimit(num)}
                        className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                          examQuestionLimit === num
                            ? "bg-m3-secondary text-m3-onSecondary"
                            : "text-m3-onSurfaceVariant"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setExamQuestionLimit("custom")}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        examQuestionLimit === "custom"
                          ? "bg-m3-secondary text-m3-onSecondary"
                          : "text-m3-onSurfaceVariant"
                      }`}
                    >
                      Kustom
                    </button>
                  </div>
                  {examQuestionLimit === "custom" && (
                    <input
                      type="number"
                      min={1}
                      max={examQuestions.length || 50}
                      value={customExamLimit}
                      onChange={(e) => setCustomExamLimit(Number(e.target.value))}
                      placeholder="Jumlah soal ujian..."
                      className="w-full mt-1.5 p-1.5 text-base sm:text-xs border border-m3-outline rounded-lg bg-m3-surface text-m3-onSurface font-semibold tabular-nums"
                    />
                  )}
                </div>
              </div>

              {/* Daftar Soal */}
              <div className="space-y-4">
                <div className="flex justify-between items-center flex-wrap gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-m3-onSurface tabular-nums">
                      Daftar Soal Ujian ({examQuestions.length})
                    </h4>
                    {examQuestions.length > 0 && (
                      <p className="text-xs text-m3-onSurfaceVariant font-medium mt-0.5 tabular-nums">
                        {examQuestions.filter(q => q.type === "tf").length} Benar/Salah • {examQuestions.filter(q => q.type !== "tf").length} Pilihan Ganda
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {examQuestions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Apakah Anda yakin ingin menghapus seluruh ${examQuestions.length} butir soal ini?`)) {
                            setExamQuestions([]);
                          }
                        }}
                        className="px-2.5 py-1.5 text-m3-error hover:bg-m3-errorContainer/50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Reset Semua Soal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAddManualQuestion}
                      className="px-3 py-1.5 bg-m3-surfaceLow border border-m3-outline hover:bg-m3-outline/30 text-m3-onSurface rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tambah Soal Manual
                    </button>
                  </div>
                </div>

                {examQuestions.length === 0 ? (
                  <div className="text-center p-8 border border-dashed border-m3-outline rounded-2xl text-m3-onSurfaceVariant text-xs">
                    Belum ada soal ujian. Klik tombol <strong>&quot;Generate Soal&quot;</strong> di atas atau tambah manual.
                  </div>
                ) : (
                  examQuestions.map((q, qIdx) => {
                    const isQArabic = q.language === "ar" || isArabicText(q.question) || (q.options || []).some((o: string) => isArabicText(o));
                    const isTf = q.type === "tf" || (Array.isArray(q.options) && q.options.length === 2 && (
                      q.options[0]?.toLowerCase() === "benar" ||
                      q.options[0] === "صحيح" ||
                      q.options[1]?.toLowerCase() === "salah" ||
                      q.options[1] === "خطأ"
                    ));

                    return (
                      <div key={q.id || qIdx} className="p-4 bg-m3-surfaceLow border border-m3-outline rounded-xl space-y-3">
                        {/* Header Soal */}
                        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-m3-outline">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="w-6 h-6 rounded-full bg-mti-navy text-white flex items-center justify-center text-xs font-semibold shrink-0 tabular-nums">
                              {qIdx + 1}
                            </span>
                            {isTf ? (
                              <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer">
                                Benar / Salah
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-m3-surface text-m3-onSurface border border-m3-outline">
                                Pilihan Ganda (ABC)
                              </span>
                            )}

                            {isQArabic && (
                              <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-m3-tertiaryContainer text-m3-onTertiaryContainer">
                                Arab
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => switchQuestionType(qIdx, isTf ? "mc" : "tf")}
                              className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-m3-surface hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline transition-colors cursor-pointer"
                              title={isTf ? "Ubah butir soal ini ke Pilihan Ganda ABC" : "Ubah butir soal ini ke Benar / Salah"}
                            >
                              Ubah ke {isTf ? "Pilihan Ganda (ABC)" : "Benar / Salah"}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setExamQuestions(prev => prev.filter((_, idx) => idx !== qIdx))}
                            aria-label="Hapus Soal"
                            className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error rounded-lg cursor-pointer"
                            title="Hapus Soal"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Pertanyaan */}
                        <div className="flex items-start gap-2">
                          <input
                            type="text"
                            dir={isQArabic ? "rtl" : "ltr"}
                            value={q.question}
                            onChange={(e) => {
                              const val = e.target.value;
                              setExamQuestions(prev => prev.map((item, idx) => idx === qIdx ? { ...item, question: val } : item));
                            }}
                            placeholder={isQArabic ? "نص السؤال هنا..." : `Tuliskan pertanyaan/pernyataan nomor ${qIdx + 1}...`}
                            className={`flex-1 p-2.5 text-base sm:text-xs border border-m3-outline rounded-xl font-medium outline-none focus:ring-2 focus:ring-m3-primary bg-m3-surface text-m3-onSurface ${isQArabic ? "text-right font-arabic text-base" : ""}`}
                          />
                        </div>

                        {/* Opsi Jawaban */}
                        {isTf ? (
                          /* Mode Benar / Salah (2 Opsi) */
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-2">
                            {/* Opsi 0: Benar / صحيح */}
                            <div
                              onClick={() => {
                                setExamQuestions(prev => prev.map((item, idx) => idx === qIdx ? { ...item, correctIndex: 0 } : item));
                              }}
                              className={`p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                q.correctIndex === 0
                                  ? "border-m3-secondary bg-m3-secondaryContainer/45 text-m3-onSurface font-semibold"
                                  : "border-m3-outline bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurfaceVariant"
                              }`}
                            >
                              <div className="flex items-center gap-2 flex-1">
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                  q.correctIndex === 0 ? "bg-m3-secondary text-m3-onSecondary" : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline"
                                }`}>
                                  <Check className="w-3 h-3" />
                                </div>
                                <input
                                  type="text"
                                  value={q.options?.[0] || (isQArabic ? "صحيح" : "Benar")}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setExamQuestions(prev => prev.map((item, idx) => {
                                      if (idx === qIdx) {
                                        const opts = [...(item.options || ["Benar", "Salah"])];
                                        opts[0] = val;
                                        return { ...item, options: opts };
                                      }
                                      return item;
                                    }));
                                  }}
                                  className={`bg-transparent text-base sm:text-xs font-semibold outline-none flex-1 ${isQArabic ? "font-arabic" : ""}`}
                                />
                              </div>
                              {q.correctIndex === 0 && (
                                <span className="text-xs font-semibold text-m3-onSecondaryContainer bg-m3-secondaryContainer px-2 py-0.5 rounded-full shrink-0">
                                  Kunci Benar
                                </span>
                              )}
                            </div>

                            {/* Opsi 1: Salah / خطأ */}
                            <div
                              onClick={() => {
                                setExamQuestions(prev => prev.map((item, idx) => idx === qIdx ? { ...item, correctIndex: 1 } : item));
                              }}
                              className={`p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                q.correctIndex === 1
                                  ? "border-m3-error bg-m3-errorContainer/50 text-m3-onSurface font-semibold"
                                  : "border-m3-outline bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurfaceVariant"
                              }`}
                            >
                              <div className="flex items-center gap-2 flex-1">
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                  q.correctIndex === 1 ? "bg-m3-error text-white" : "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline"
                                }`}>
                                  <X className="w-3 h-3" />
                                </div>
                                <input
                                  type="text"
                                  value={q.options?.[1] || (isQArabic ? "خطأ" : "Salah")}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setExamQuestions(prev => prev.map((item, idx) => {
                                      if (idx === qIdx) {
                                        const opts = [...(item.options || ["Benar", "Salah"])];
                                        opts[1] = val;
                                        return { ...item, options: opts };
                                      }
                                      return item;
                                    }));
                                  }}
                                  className={`bg-transparent text-base sm:text-xs font-semibold outline-none flex-1 ${isQArabic ? "font-arabic" : ""}`}
                                />
                              </div>
                              {q.correctIndex === 1 && (
                                <span className="text-xs font-semibold text-m3-onErrorContainer bg-m3-errorContainer px-2 py-0.5 rounded-full shrink-0">
                                  Kunci Benar
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          /* Mode Pilihan Ganda (ABC) */
                          <div className="space-y-2 pl-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {(q.options || ["", "", ""]).map((optVal: string, optIdx: number) => {
                                const lettersEn = ["A", "B", "C", "D", "E"];
                                const lettersAr = ["أ", "ب", "ج", "د", "هـ"];
                                const labelLetter = isQArabic ? (lettersAr[optIdx] || optIdx + 1) : (lettersEn[optIdx] || optIdx + 1);
                                const isCorrect = q.correctIndex === optIdx;

                                return (
                                  <div
                                    key={optIdx}
                                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs transition-colors ${
                                      isCorrect
                                        ? "border-m3-secondary bg-m3-secondaryContainer/45"
                                        : "border-m3-outline bg-m3-surface"
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExamQuestions(prev => prev.map((item, idx) => idx === qIdx ? { ...item, correctIndex: optIdx } : item));
                                      }}
                                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-semibold cursor-pointer shrink-0 transition-colors ${
                                        isCorrect ? "bg-m3-secondary text-m3-onSecondary" : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:bg-m3-outline/30"
                                      }`}
                                      title="Klik untuk jadikan kunci jawaban benar"
                                    >
                                      {labelLetter}
                                    </button>
                                    <input
                                      type="text"
                                      dir={isQArabic ? "rtl" : "ltr"}
                                      value={optVal}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setExamQuestions(prev => prev.map((item, idx) => {
                                          if (idx === qIdx) {
                                            const nextOpts = [...(item.options || ["", "", ""])];
                                            nextOpts[optIdx] = val;
                                            return { ...item, options: nextOpts };
                                          }
                                          return item;
                                        }));
                                      }}
                                      placeholder={`Pilihan ${labelLetter}...`}
                                      className={`flex-1 bg-transparent outline-none text-base sm:text-xs text-m3-onSurface ${isQArabic ? "text-right font-arabic" : ""}`}
                                    />
                                    {isCorrect && (
                                      <span className="text-xs font-semibold text-m3-secondary shrink-0">
                                        Kunci
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Tombol Tambah / Hapus Opsi ABC */}
                            <div className="flex items-center gap-2 pt-1">
                              {(q.options || []).length < 5 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExamQuestions(prev => prev.map((item, idx) => {
                                      if (idx === qIdx) {
                                        const nextOpts = [...(item.options || ["", "", ""]), ""];
                                        return { ...item, options: nextOpts };
                                      }
                                      return item;
                                    }));
                                  }}
                                  className="text-xs font-semibold text-m3-primary hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  + Tambah Opsi
                                </button>
                              )}
                              {(q.options || []).length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExamQuestions(prev => prev.map((item, idx) => {
                                      if (idx === qIdx) {
                                        const nextOpts = (item.options || []).slice(0, -1);
                                        const nextCorrect = Math.min(item.correctIndex || 0, nextOpts.length - 1);
                                        return { ...item, options: nextOpts, correctIndex: nextCorrect };
                                      }
                                      return item;
                                    }));
                                  }}
                                  className="text-xs font-semibold text-m3-error hover:underline flex items-center gap-1 cursor-pointer ml-2"
                                >
                                  - Kurangi Opsi Terakhir
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Footer Modal Ujian */}
            <div className="pt-4 border-t border-m3-outline flex justify-between items-center gap-3 mt-3">
              <span className="text-xs text-m3-onSurfaceVariant tabular-nums">
                Total: <strong className="text-m3-onSurface">{examQuestions.length}</strong> soal • KKM: <strong className="text-m3-onSurface">{examPassingGrade}</strong>
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setManagingExamDauroh(null)}
                  className="px-4 py-2 bg-m3-surfaceLow hover:bg-m3-outline/30 text-m3-onSurface border border-m3-outline font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={examLoading}
                  onClick={handleSaveExam}
                  className="px-6 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {examLoading ? "Menyimpan..." : "Simpan Ujian Dauroh"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
