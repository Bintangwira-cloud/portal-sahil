"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { getDb } from "@/lib/firebase";
import { 
  collection, getDocs, query, orderBy, where, addDoc, updateDoc, 
  deleteDoc, doc, getDoc, setDoc, writeBatch 
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { 
  Wallet, Settings, BookOpen, Plus, Search, Filter, CheckCircle, 
  Clock, Trash2, X, AlertTriangle, ShieldCheck, CheckCircle2, 
  PackageCheck, DollarSign, Send, ArrowUpDown, 
  BookMarked, Users, Check, AlertCircle, Layers, Edit2,
  Package, ChevronDown, CheckCheck, Download, ChevronRight, HelpCircle,
  ShoppingBag, CheckSquare, RefreshCw, Printer, Copy, FileText,
  Boxes, Landmark, TrendingUp, BarChart3, AlertOctagon
} from "lucide-react";
import dynamic from "next/dynamic";
const KeuanganDashboard = dynamic(() => import("@/components/KeuanganDashboard"), { ssr: false });
import * as XLSX from "xlsx";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { 
  KELAS_ANGKATAN, KATEGORI_SEKOLAH, MATA_PELAJARAN, 
  getClassesForCategory, normalizeClassName, getEquivalentClasses,
  CURRICULUM_SUBJECT_BOOK_MAPPINGS, getSubjectsForCategory, SubjectCurriculumInfo,
  resolveBookCategory
} from "@/lib/constants";
import { InventoryItem, Invoice, SystemSettings } from "@/types";
import { getWIBDateString } from "@/lib/utils/date";

const formatRupiah = (val: number | string) => {
  const num = typeof val === "string" ? Number(val.replace(/[^0-9]/g, "")) : val;
  return "Rp " + (num || 0).toLocaleString("id-ID");
};

export default function KeuanganAdmin() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  
  // 7 Unified Workspace Tabs
  const [activeTab, setActiveTab] = useState<"matriks_kelas" | "master_kitab" | "procurement" | "spp_kas" | "sarpras" | "buat_invoice" | "dashboard" | "settings">("matriks_kelas");
  const [loading, setLoading] = useState(true);

  // Sync tab with URL query (?tab=sarpras, ?tab=master_kitab, etc.)
  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    const validTabs = ["matriks_kelas", "master_kitab", "procurement", "spp_kas", "sarpras", "buat_invoice", "dashboard", "settings"];
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);
  
  // Core Database States
  const [students, setStudents] = useState<any[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [allInvoices, setAllInvoices] = useState<Invoice[]>([]);
  
  // System Settings State
  const [settings, setSettings] = useState<SystemSettings>({ 
    keuanganEnabled: false, 
    betaTesters: [],
    hideBookBillingFromStudents: true 
  });
  const [betaTesterInput, setBetaTesterInput] = useState("");

  // =========================================================================
  // TAB 1: MATRIKS KELAS & SISWA
  // =========================================================================
  const [selectedCategory, setSelectedCategory] = useState<string>("SMA");
  const [selectedClass, setSelectedClass] = useState<string>("SMA Kelas 1");
  const [searchStudent, setSearchStudent] = useState<string>("");
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<"ALL" | "KURANG" | "LUNAS" | "BELUM_TERIMA">("ALL");
  const [showPriceListBanner, setShowPriceListBanner] = useState<boolean>(true);

  // =========================================================================
  // SLIDE-OVER DRAWER SISWA
  // =========================================================================
  const [selectedDrawerStudent, setSelectedDrawerStudent] = useState<any>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerActiveSubTab, setDrawerActiveSubTab] = useState<"buku" | "spp" | "bayar" | "kwitansi">("buku");
  const [drawerPayNominal, setDrawerPayNominal] = useState("");
  const [drawerPayMethod, setDrawerPayMethod] = useState<"transfer" | "cash">("transfer");
  const [drawerPayNotes, setDrawerPayNotes] = useState("");
  const [drawerCustomItemName, setDrawerCustomItemName] = useState("");
  const [drawerCustomItemType, setDrawerCustomItemType] = useState<"SPP" | "Buku" | "Seragam" | "Lainnya">("SPP");
  const [drawerCustomItemAmount, setDrawerCustomItemAmount] = useState("");

  // =========================================================================
  // TAB 2: MASTER KITAB & KATALOG BUKU
  // =========================================================================
  const [bookCategoryFilter, setBookCategoryFilter] = useState<string>("ALL");
  const [bookClassFilter, setBookClassFilter] = useState<string>("ALL");
  const [bookSearch, setBookSearch] = useState<string>("");
  const [bookSortBy, setBookSortBy] = useState<"name" | "price" | "class" | "stock">("class");
  const [bookSortDir, setBookSortDir] = useState<"asc" | "desc">("asc");

  // Modal Tambah / Edit Buku
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [bookEditId, setBookEditId] = useState<string>("");
  const [bookFormName, setBookFormName] = useState<string>("");
  const [bookFormSubject, setBookFormSubject] = useState<string>("");
  const [bookFormCategory, setBookFormCategory] = useState<string>("SMA");
  const [bookFormClass, setBookFormClass] = useState<string>("SMA Kelas 1");
  const [bookFormPrice, setBookFormPrice] = useState<string>("");
  const [bookFormQuantity, setBookFormQuantity] = useState<string>("0");
  const [bookFormPublisher, setBookFormPublisher] = useState<string>("");
  const [bookFormNotes, setBookFormNotes] = useState<string>("");
  const [isCustomSubject, setIsCustomSubject] = useState<boolean>(false);

  // =========================================================================
  // TAB 3: KALKULATOR PENGADAAN (PROCUREMENT)
  // =========================================================================
  const [procurementCategoryFilter, setProcurementCategoryFilter] = useState<string>("ALL");
  const [procurementOnlyDeficit, setProcurementOnlyDeficit] = useState<boolean>(false);

  // =========================================================================
  // TAB 4: SPP & KAS SISWA
  // =========================================================================
  const [sppFilterCategory, setSppFilterCategory] = useState<string>("SMA");
  const [sppFilterClass, setSppFilterClass] = useState<string>("ALL");
  const [sppFilterMonth, setSppFilterMonth] = useState<string>(new Date().toLocaleString("id-ID", { month: "long" }));
  const [sppSearch, setSppSearch] = useState<string>("");

  // =========================================================================
  // TAB 5: SARPRAS & ASET LEMBAGA
  // =========================================================================
  const [sarprasSearch, setSarprasSearch] = useState("");
  const [isSarprasModalOpen, setIsSarprasModalOpen] = useState(false);
  const [sarprasEditId, setSarprasEditId] = useState("");
  const [sarprasFormName, setSarprasFormName] = useState("");
  const [sarprasFormCode, setSarprasFormCode] = useState("");
  const [sarprasFormLocation, setSarprasFormLocation] = useState("Kantor / Gudang");
  const [sarprasFormQty, setSarprasFormQty] = useState("1");
  const [sarprasFormCondition, setSarprasFormCondition] = useState("Baik");
  const [sarprasFormNotes, setSarprasFormNotes] = useState("");

  // =========================================================================
  // TAB 6: KHUSUS PEMBUAT INVOICE & KWITANSI SISWA (INVOICE MAKER)
  // =========================================================================
  const [invoiceStudentId, setInvoiceStudentId] = useState<string>("");
  const [invoiceCategory, setInvoiceCategory] = useState<"SPP" | "Buku" | "Seragam" | "Uang Pangkal" | "Dauroh" | "Lainnya">("SPP");
  const [invoiceItemName, setInvoiceItemName] = useState<string>("");
  const [invoiceAmount, setInvoiceAmount] = useState<string>("");
  const [invoicePaymentMethod, setInvoicePaymentMethod] = useState<"transfer" | "cash" | "qris">("transfer");
  const [invoiceStatus, setInvoiceStatus] = useState<"Lunas" | "Aktif">("Lunas");
  const [invoiceNotes, setInvoiceNotes] = useState<string>("");
  const [invoiceCustomNumber, setInvoiceCustomNumber] = useState<string>("");
  const [invoiceDate, setInvoiceDate] = useState<string>(getWIBDateString());
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState<boolean>(false);
  const [activePreviewInvoice, setActivePreviewInvoice] = useState<any | null>(null);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState<string>("");
  const [invoiceCategoryFilter, setInvoiceCategoryFilter] = useState<string>("ALL");
  const [invoiceToast, setInvoiceToast] = useState<string | null>(null);

  // =========================================================================
  // INITIAL DATA FETCHING
  // =========================================================================
  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!isDrawerOpen && !isBookModalOpen && !isSarprasModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isSarprasModalOpen) setIsSarprasModalOpen(false);
        else if (isBookModalOpen) setIsBookModalOpen(false);
        else if (isDrawerOpen) closeStudentDrawer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, isBookModalOpen, isSarprasModalOpen]);

  const fetchInitialData = async () => {
    const db = getDb();
    if (!db) return;
    setLoading(true);
    try {
      // 1. Fetch Students
      const qSiswa = query(collection(db, "users"), where("role", "==", "siswa"));
      const snapSiswa = await getDocs(qSiswa);
      setStudents(snapSiswa.docs.map(d => ({ id: d.id, ...d.data() })));

      // 2. Fetch All Inventory (Buku & Sarpras)
      const snapInv = await getDocs(query(collection(db, "inventory")));
      setInventory(snapInv.docs.map(d => ({ id: d.id, ...d.data() } as InventoryItem)));

      // 3. Fetch Invoices
      const snapInvs = await getDocs(query(collection(db, "invoices")));
      setAllInvoices(snapInvs.docs.map(d => ({ id: d.id, ...d.data() } as Invoice)));

      // 4. Fetch System Settings
      const snapSet = await getDoc(doc(db, "settings", "keuangan"));
      if (snapSet.exists()) {
        const d = snapSet.data() as SystemSettings;
        setSettings(d);
        setBetaTesterInput(d.betaTesters ? d.betaTesters.join(", ") : "");
      }
    } catch (e) {
      console.error("Gagal memuat data keuangan:", e);
    }
    setLoading(false);
  };

  // =========================================================================
  // GLOBAL STATS / KPI BAR (TOP HEADER)
  // =========================================================================
  const globalKPI = useMemo(() => {
    const totalStudentsCount = students.length;
    
    // Inventory Books
    const bookItems = inventory.filter(i => i.category === "Buku");
    const totalBookTitles = bookItems.length;
    const totalPhysicalBooks = bookItems.reduce((acc, b) => acc + (b.quantity || 0), 0);
    const criticalStockBooks = bookItems.filter(b => (b.quantity || 0) <= (b.minStock ?? 2));

    // Cashflow Invoices
    const paidInvoices = allInvoices.filter(i => i.status === "Lunas");
    const totalCashIn = paidInvoices.reduce((acc, i) => acc + (i.amount || 0), 0);

    const pendingInvoices = allInvoices.filter(i => i.status === "Aktif");
    const totalPendingDebt = pendingInvoices.reduce((acc, i) => acc + (i.amount || 0), 0);

    // Sarpras count
    const sarprasItems = inventory.filter(i => i.category === "Sarpras");
    const totalSarprasUnits = sarprasItems.reduce((acc, s) => acc + (s.quantity || 0), 0);

    return {
      totalStudentsCount,
      totalBookTitles,
      totalPhysicalBooks,
      criticalStockBooksCount: criticalStockBooks.length,
      totalCashIn,
      totalPendingDebt,
      totalSarprasUnits
    };
  }, [students, inventory, allInvoices]);

  // =========================================================================
  // SETTINGS CONTROLLERS
  // =========================================================================
  const saveSettings = async () => {
    const db = getDb();
    if (!db) return;
    try {
      const testers = betaTesterInput.split(",").map(t => t.trim()).filter(t => t);
      const newSet: SystemSettings = { 
        keuanganEnabled: settings.keuanganEnabled, 
        betaTesters: testers,
        hideBookBillingFromStudents: settings.hideBookBillingFromStudents ?? true
      };
      await setDoc(doc(db, "settings", "keuangan"), newSet);
      setSettings(newSet);
      alert("Pengaturan tersimpan!");
    } catch(e) {
      alert("Gagal menyimpan.");
    }
  };

  const toggleFeature = async () => {
    const db = getDb();
    if (!db) return;
    try {
      const newVal = !settings.keuanganEnabled;
      await setDoc(doc(db, "settings", "keuangan"), { keuanganEnabled: newVal }, { merge: true });
      setSettings(prev => ({ ...prev, keuanganEnabled: newVal }));
    } catch(e) {}
  };

  const toggleHideBookBilling = async () => {
    const db = getDb();
    if (!db) return;
    try {
      const newVal = !settings.hideBookBillingFromStudents;
      await setDoc(doc(db, "settings", "keuangan"), { hideBookBillingFromStudents: newVal }, { merge: true });
      setSettings(prev => ({ ...prev, hideBookBillingFromStudents: newVal }));
    } catch(e) {}
  };

  // =========================================================================
  // BOOK CRUD & QUICK RESTOCK CONTROLLER (CURRICULUM SYNCED)
  // =========================================================================
  const openAddBookModal = (targetCategory?: string, targetClass?: string) => {
    const cat = targetCategory || selectedCategory || "SMA";
    const cls = targetClass || selectedClass || getClassesForCategory(cat)[0] || "SMA Kelas 1";
    const availableSubjects = getSubjectsForCategory(cat);
    const firstPreset = availableSubjects[0];

    setBookEditId("");
    setBookFormCategory(cat);
    setBookFormClass(cls);
    
    if (firstPreset) {
      setBookFormSubject(firstPreset.subject);
      setBookFormName(firstPreset.defaultBookTitle);
      setBookFormPrice(firstPreset.defaultPrice ? firstPreset.defaultPrice.toString() : "65000");
      setIsCustomSubject(false);
    } else {
      setBookFormSubject("");
      setBookFormName("");
      setBookFormPrice("65000");
      setIsCustomSubject(true);
    }
    
    setBookFormQuantity("0");
    setBookFormPublisher("");
    setBookFormNotes("");
    setIsBookModalOpen(true);
  };

  const openEditBookModal = (item: InventoryItem) => {
    const resolvedCat = resolveBookCategory(item.brand, item.allocationValue);
    const classList = getClassesForCategory(resolvedCat);
    
    // Normalize or match class
    let resolvedClass = item.allocationValue || classList[0] || "SMA Kelas 1";
    if (!classList.includes(resolvedClass)) {
      const norm = normalizeClassName(resolvedClass);
      if (classList.includes(norm)) {
        resolvedClass = norm;
      } else if (!item.allocationValue) {
        resolvedClass = classList[0] || "SMA Kelas 1";
      }
    }

    setBookEditId(item.id!);
    setBookFormName(item.name);
    setBookFormSubject(item.subCategory || item.name);
    setBookFormCategory(resolvedCat);
    setBookFormClass(resolvedClass);
    setBookFormPrice(item.price ? item.price.toString() : "65000");
    setBookFormQuantity((item.quantity || 0).toString());
    
    // If brand was a custom publisher like "Perct Bandung", preserve it in publisher field if variant is empty
    const isStandardCat = ["SMA", "MTI", "Marwah", "SD", "TK"].includes(item.brand || "");
    const publisherNote = item.variant || (!isStandardCat ? item.brand : "") || "";
    setBookFormPublisher(publisherNote);
    setBookFormNotes(item.notes || "");
    
    const available = getSubjectsForCategory(resolvedCat);
    const exists = available.some(s => s.subject === item.subCategory);
    setIsCustomSubject(!exists);
    
    setIsBookModalOpen(true);
  };

  const handleSelectSubjectPreset = (subjectName: string) => {
    if (subjectName === "CUSTOM") {
      setIsCustomSubject(true);
      return;
    }
    
    setIsCustomSubject(false);
    setBookFormSubject(subjectName);
    
    const found = CURRICULUM_SUBJECT_BOOK_MAPPINGS.find(m => m.subject === subjectName);
    if (found) {
      setBookFormName(found.defaultBookTitle);
      if (found.defaultPrice) {
        setBookFormPrice(found.defaultPrice.toString());
      }
    }
  };

  const handleApplyPresetChip = (preset: SubjectCurriculumInfo) => {
    setIsCustomSubject(false);
    setBookFormSubject(preset.subject);
    setBookFormName(preset.defaultBookTitle);
    if (preset.defaultPrice) {
      setBookFormPrice(preset.defaultPrice.toString());
    }
  };

  const handleCategoryChangeInBookModal = (newCat: string) => {
    setBookFormCategory(newCat);
    const classList = getClassesForCategory(newCat);
    setBookFormClass(classList[0] || "");
    
    const availableSubjects = getSubjectsForCategory(newCat);
    if (availableSubjects.length > 0) {
      const first = availableSubjects[0];
      setBookFormSubject(first.subject);
      setBookFormName(first.defaultBookTitle);
      setBookFormPrice(first.defaultPrice ? first.defaultPrice.toString() : "65000");
      setIsCustomSubject(false);
    } else {
      setIsCustomSubject(true);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db) return;

    try {
      const payload: Partial<InventoryItem> = {
        name: bookFormName.trim(),
        category: "Buku",
        subCategory: bookFormSubject,
        brand: bookFormCategory,
        allocationType: "kelas",
        allocationValue: bookFormClass,
        price: parseFloat(bookFormPrice) || 0,
        quantity: parseInt(bookFormQuantity) || 0,
        variant: bookFormPublisher.trim(),
        unit: "buku",
        notes: bookFormNotes.trim(),
        lastUpdated: Date.now(),
        updatedBy: user?.name || "Admin"
      };

      if (bookEditId) {
        await updateDoc(doc(db, "inventory", bookEditId), payload);
        setInventory(prev => prev.map(i => i.id === bookEditId ? { ...i, ...payload } as InventoryItem : i));
      } else {
        const ref = await addDoc(collection(db, "inventory"), payload);
        setInventory([{ id: ref.id, ...payload } as InventoryItem, ...inventory]);
      }

      setIsBookModalOpen(false);
      alert("Data kitab berhasil disimpan!");
    } catch (err: any) {
      console.error(err);
      alert("Gagal menyimpan data kitab: " + err.message);
    }
  };

  const handleDeleteBook = async (id: string, name: string) => {
    if (!confirm(`Hapus kitab "${name}" dari master inventaris?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "inventory", id));
      setInventory(prev => prev.filter(i => i.id !== id));
    } catch (err: any) {
      alert("Gagal menghapus kitab: " + err.message);
    }
  };

  // Quick Restock (+N pcs) directly from UI
  const handleQuickRestock = async (bookId: string, addQty: number) => {
    const db = getDb();
    if (!db) return;
    const item = inventory.find(i => i.id === bookId);
    if (!item) return;

    try {
      const newQty = (item.quantity || 0) + addQty;
      await updateDoc(doc(db, "inventory", bookId), {
        quantity: newQty,
        lastUpdated: Date.now()
      });
      setInventory(prev => prev.map(i => i.id === bookId ? { ...i, quantity: newQty } : i));
    } catch (e: any) {
      alert("Gagal restock: " + e.message);
    }
  };

  // =========================================================================
  // SARPRAS CRUD CONTROLLER
  // =========================================================================
  const openAddSarprasModal = () => {
    setSarprasEditId("");
    setSarprasFormName("");
    setSarprasFormCode(`AST-${Math.floor(1000 + Math.random() * 9000)}`);
    setSarprasFormLocation("Kantor / Gudang");
    setSarprasFormQty("1");
    setSarprasFormCondition("Baik");
    setSarprasFormNotes("");
    setIsSarprasModalOpen(true);
  };

  const openEditSarprasModal = (item: InventoryItem) => {
    setSarprasEditId(item.id!);
    setSarprasFormName(item.name);
    setSarprasFormCode(item.itemCode || "");
    setSarprasFormLocation(item.allocationValue || "Gudang");
    setSarprasFormQty((item.quantity || 1).toString());
    setSarprasFormCondition(item.variant || "Baik");
    setSarprasFormNotes(item.notes || "");
    setIsSarprasModalOpen(true);
  };

  const handleSaveSarpras = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db) return;

    try {
      const payload: Partial<InventoryItem> = {
        name: sarprasFormName.trim(),
        category: "Sarpras",
        itemCode: sarprasFormCode.trim(),
        allocationType: "gudang",
        allocationValue: sarprasFormLocation.trim(),
        quantity: parseInt(sarprasFormQty) || 1,
        variant: sarprasFormCondition,
        unit: "unit",
        notes: sarprasFormNotes.trim(),
        lastUpdated: Date.now(),
        updatedBy: user?.name || "Admin"
      };

      if (sarprasEditId) {
        await updateDoc(doc(db, "inventory", sarprasEditId), payload);
        setInventory(prev => prev.map(i => i.id === sarprasEditId ? { ...i, ...payload } as InventoryItem : i));
      } else {
        const ref = await addDoc(collection(db, "inventory"), payload);
        setInventory([{ id: ref.id, ...payload } as InventoryItem, ...inventory]);
      }

      setIsSarprasModalOpen(false);
      alert("Aset sarpras berhasil disimpan!");
    } catch (err: any) {
      alert("Gagal menyimpan sarpras: " + err.message);
    }
  };

  const handleDeleteSarpras = async (id: string, name: string) => {
    if (!confirm(`Hapus aset "${name}" dari inventaris?`)) return;
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, "inventory", id));
      setInventory(prev => prev.filter(i => i.id !== id));
    } catch (err: any) {
      alert("Gagal menghapus aset: " + err.message);
    }
  };

  // =========================================================================
  // CORE STATUS CONTROLLER: Set Exact Status for Student & Book
  // =========================================================================
  const handleSetStudentBookStatus = async (
    student: any, 
    book: InventoryItem, 
    newStatus: "belum" | "diberikan_belum_lunas" | "lunas_transfer" | "lunas_cash" | "bebas"
  ) => {
    const db = getDb();
    if (!db) return;

    const existingInv = allInvoices.find(inv => 
      inv.studentId === student.id && (inv.inventoryId === book.id || inv.itemName.includes(book.name))
    );

    try {
      if (newStatus === "belum") {
        if (existingInv && existingInv.distributionStatus === "sudah_diterima") {
          await updateDoc(doc(db, "inventory", book.id!), {
            quantity: (book.quantity || 0) + 1,
            lastUpdated: Date.now()
          });
          setInventory(prev => prev.map(i => i.id === book.id ? { ...i, quantity: (i.quantity || 0) + 1 } : i));
        }

        if (existingInv) {
          await updateDoc(doc(db, "invoices", existingInv.id!), {
            distributionStatus: "belum_diterima",
            status: "Estimasi",
            paidDate: null,
            paymentMethod: null
          });
          setAllInvoices(prev => prev.map(i => i.id === existingInv.id ? {
            ...i,
            distributionStatus: "belum_diterima",
            status: "Estimasi",
            paidDate: undefined,
            paymentMethod: undefined
          } : i));
        }
      } 
      else if (newStatus === "diberikan_belum_lunas") {
        if (!existingInv || existingInv.distributionStatus !== "sudah_diterima") {
          if ((book.quantity || 0) <= 0) {
            alert(`Stok buku "${book.name}" habis di gudang! Silakan restock terlebih dahulu.`);
            return;
          }
          await updateDoc(doc(db, "inventory", book.id!), {
            quantity: book.quantity - 1,
            lastUpdated: Date.now()
          });
          setInventory(prev => prev.map(i => i.id === book.id ? { ...i, quantity: i.quantity - 1 } : i));
        }

        if (existingInv) {
          await updateDoc(doc(db, "invoices", existingInv.id!), {
            distributionStatus: "sudah_diterima",
            status: "Aktif",
            paidDate: null,
            paymentMethod: null
          });
          setAllInvoices(prev => prev.map(i => i.id === existingInv.id ? {
            ...i,
            distributionStatus: "sudah_diterima",
            status: "Aktif",
            paidDate: undefined,
            paymentMethod: undefined
          } : i));
        } else {
          const newPayload: Invoice = {
            studentId: student.id,
            studentName: student.name,
            className: student.className || selectedClass,
            type: "Buku",
            itemName: book.variant ? `${book.name} (${book.variant})` : book.name,
            amount: book.price || 0,
            status: "Aktif",
            inventoryId: book.id,
            distributionStatus: "sudah_diterima",
            timestamp: Date.now()
          };
          const ref = await addDoc(collection(db, "invoices"), newPayload);
          setAllInvoices([{ id: ref.id, ...newPayload }, ...allInvoices]);
        }
      } 
      else if (newStatus === "lunas_transfer" || newStatus === "lunas_cash") {
        const method = newStatus === "lunas_transfer" ? "transfer" : "cash";
        const batch = writeBatch(db);
        const shouldDecrementStock = !existingInv || existingInv.distributionStatus !== "sudah_diterima";

        if (shouldDecrementStock) {
          if ((book.quantity || 0) <= 0) {
            alert(`Stok buku "${book.name}" habis di gudang!`);
            return;
          }
          batch.update(doc(db, "inventory", book.id!), {
            quantity: book.quantity - 1,
            lastUpdated: Date.now()
          });
        }

        const nowWibDate = getWIBDateString();
        let createdInvoicePayload: Invoice | null = null;

        if (existingInv) {
          batch.update(doc(db, "invoices", existingInv.id!), {
            distributionStatus: "sudah_diterima",
            status: "Lunas",
            paidDate: nowWibDate,
            paymentMethod: method
          });
        } else {
          const newInvRef = doc(collection(db, "invoices"));
          createdInvoicePayload = {
            id: newInvRef.id,
            studentId: student.id,
            studentName: student.name,
            className: student.className || selectedClass,
            type: "Buku",
            itemName: book.variant ? `${book.name} (${book.variant})` : book.name,
            amount: book.price || 0,
            status: "Lunas",
            paidDate: nowWibDate,
            paymentMethod: method,
            inventoryId: book.id,
            distributionStatus: "sudah_diterima",
            timestamp: Date.now()
          };
          batch.set(newInvRef, createdInvoicePayload);
        }

        await batch.commit();

        if (shouldDecrementStock) {
          setInventory(prev => prev.map(i => i.id === book.id ? { ...i, quantity: i.quantity - 1 } : i));
        }

        if (existingInv) {
          setAllInvoices(prev => prev.map(i => i.id === existingInv.id ? {
            ...i,
            distributionStatus: "sudah_diterima",
            status: "Lunas",
            paidDate: nowWibDate,
            paymentMethod: method
          } : i));
        } else if (createdInvoicePayload) {
          setAllInvoices([createdInvoicePayload, ...allInvoices]);
        }
      }
      else if (newStatus === "bebas") {
        if (existingInv) {
          const nowWibDate = getWIBDateString();
          await updateDoc(doc(db, "invoices", existingInv.id!), {
            status: "Lunas",
            amount: 0,
            distributionStatus: "sudah_diterima",
            paidDate: nowWibDate,
            paymentMethod: "bebas_biaya"
          });
          setAllInvoices(prev => prev.map(i => i.id === existingInv.id ? {
            ...i,
            status: "Lunas",
            amount: 0,
            distributionStatus: "sudah_diterima",
            paidDate: nowWibDate,
            paymentMethod: "bebas_biaya"
          } : i));
        }
      }
    } catch (err: any) {
      console.error(err);
      alert("Gagal memperbarui status buku: " + err.message);
    }
  };

  // Quick Action: Pay / Settle all books for a student in one click
  const handlePayAllBooksForStudent = async (student: any, method: "transfer" | "cash") => {
    if (!confirm(`Tandai seluruh tagihan paket buku untuk "${student.name}" menjadi LUNAS via ${method.toUpperCase()}?`)) return;

    for (const book of classCurriculumBooks) {
      await handleSetStudentBookStatus(student, book, method === "transfer" ? "lunas_transfer" : "lunas_cash");
    }
    alert(`Seluruh tagihan buku ${student.name} berhasil ditandai LUNAS!`);
  };

  // Batch Action: Deliver Complete Bundle for All Students in Class
  const handleBatchDeliverAllBooksToClass = async () => {
    if (classCurriculumBooks.length === 0) {
      alert("Belum ada buku kurikulum yang dialokasikan untuk kelas ini.");
      return;
    }

    if (!confirm(`Bagikan seluruh paket (${classCurriculumBooks.length} judul buku) ke seluruh siswa (${classStudents.length} siswa) di ${selectedClass}?`)) return;

    for (const book of classCurriculumBooks) {
      for (const student of classStudents) {
        const inv = allInvoices.find(i => i.studentId === student.id && (i.inventoryId === book.id || i.itemName.includes(book.name)));
        if (!inv || inv.distributionStatus !== "sudah_diterima") {
          await handleSetStudentBookStatus(student, book, "diberikan_belum_lunas");
        }
      }
    }
    alert(`Sukses membagikan paket buku ke seluruh kelas ${selectedClass}!`);
  };

  // =========================================================================
  // CLASS CURRICULUM BOOKS & STUDENT MATCHING
  // =========================================================================
  const classCurriculumBooks = useMemo(() => {
    return inventory.filter(i => {
      if (i.category !== "Buku") return false;
      return i.allocationValue === selectedClass || (i.brand === selectedCategory && !i.allocationValue);
    });
  }, [inventory, selectedClass, selectedCategory]);

  const totalClassPackagePrice = useMemo(() => {
    return classCurriculumBooks.reduce((sum, b) => sum + (b.price || 0), 0);
  }, [classCurriculumBooks]);

  const classStudents = useMemo(() => {
    return students.filter(s => {
      const sCls = s.className || "";
      const sCat = s.category || "";

      if (sCls === selectedClass) return true;

      const normStudent = normalizeClassName(sCls);
      const normTarget = normalizeClassName(selectedClass);
      if (normStudent === normTarget && normStudent !== "Umum") return true;

      const eqList = getEquivalentClasses(selectedClass);
      if (eqList.includes(sCls)) return true;

      if (sCat === selectedCategory || selectedClass.includes(sCat)) {
        if (selectedClass.includes("Kelas 1") && (sCls.includes("1") || sCls.includes("05") || sCls.includes("7"))) return true;
        if (selectedClass.includes("Kelas 2") && (sCls.includes("2") || sCls.includes("04") || sCls.includes("8"))) return true;
        if (selectedClass.includes("Kelas 3") && (sCls.includes("3") || sCls.includes("03") || sCls.includes("9"))) return true;
        if (selectedClass.includes("Angkatan 1") && sCls.includes("1")) return true;
        if (selectedClass.includes("Angkatan 2") && sCls.includes("2")) return true;
        if (selectedClass.includes("Angkatan 3") && sCls.includes("3")) return true;
        if (selectedClass.includes("Angkatan 4") && sCls.includes("4")) return true;
        if (selectedClass.includes("Angkatan 5") && sCls.includes("5")) return true;
        if (selectedClass.includes("Angkatan 6") && sCls.includes("6")) return true;
      }

      return false;
    }).filter(s => {
      return searchStudent ? s.name.toLowerCase().includes(searchStudent.toLowerCase()) : true;
    });
  }, [students, selectedClass, selectedCategory, searchStudent]);

  // Stock Readiness Alerts for Class
  const stockReadinessAlerts = useMemo(() => {
    const studentCount = classStudents.length;
    if (studentCount === 0 || classCurriculumBooks.length === 0) return [];

    return classCurriculumBooks.map(book => {
      const deficit = Math.max(0, studentCount - (book.quantity || 0));
      return {
        bookId: book.id!,
        bookName: book.name,
        required: studentCount,
        available: book.quantity || 0,
        deficit,
        isDeficit: deficit > 0,
        estimatedCost: deficit * (book.price || 0)
      };
    }).filter(a => a.isDeficit);
  }, [classStudents, classCurriculumBooks]);

  // Class Matrix Calculation
  const classMatrixData = useMemo(() => {
    return classStudents.map(student => {
      const studentInvs = allInvoices.filter(i => i.studentId === student.id && i.type === "Buku");

      let totalBooksDelivered = 0;
      let totalAssignedAmount = 0;
      let totalPaidAmount = 0;

      const bookDetails = classCurriculumBooks.map(book => {
        const inv = studentInvs.find(i => i.inventoryId === book.id || i.itemName.includes(book.name));
        const isReceived = inv?.distributionStatus === "sudah_diterima";
        const isPaid = inv?.status === "Lunas";
        const isBilled = inv?.status === "Aktif";
        const paymentMethod = inv?.paymentMethod;
        const bookPrice = book.price || 0;

        let statusKey: "belum" | "diberikan_belum_lunas" | "lunas_transfer" | "lunas_cash" | "bebas" = "belum";
        if (isReceived && isPaid) {
          if (paymentMethod === "cash") statusKey = "lunas_cash";
          else if (paymentMethod === "bebas_biaya") statusKey = "bebas";
          else statusKey = "lunas_transfer";
        } else if (isReceived) {
          statusKey = "diberikan_belum_lunas";
        }

        if (isReceived) {
          totalBooksDelivered += 1;
          totalAssignedAmount += (statusKey === "bebas" ? 0 : bookPrice);
        }

        if (isPaid) {
          totalPaidAmount += (statusKey === "bebas" ? 0 : (inv?.amount ?? bookPrice));
        }

        return {
          bookId: book.id,
          bookName: book.name,
          bookPrice,
          isReceived,
          isPaid,
          isBilled,
          statusKey,
          paymentMethod,
          invoiceId: inv?.id
        };
      });

      const remainingDebt = Math.max(0, totalAssignedAmount - totalPaidAmount);
      const isCompleteBooks = classCurriculumBooks.length > 0 && totalBooksDelivered === classCurriculumBooks.length;
      const isFullySettled = totalAssignedAmount > 0 && remainingDebt === 0;

      return {
        student,
        bookDetails,
        totalBooksDelivered,
        totalCurriculumBooks: classCurriculumBooks.length,
        totalAssignedAmount,
        totalPaidAmount,
        remainingDebt,
        isCompleteBooks,
        isFullySettled
      };
    }).filter(row => {
      if (filterPaymentStatus === "KURANG") return row.remainingDebt > 0;
      if (filterPaymentStatus === "LUNAS") return row.isFullySettled;
      if (filterPaymentStatus === "BELUM_TERIMA") return !row.isCompleteBooks;
      return true;
    });
  }, [classStudents, classCurriculumBooks, allInvoices, filterPaymentStatus]);

  // Helper for Clean Short Class Labels (e.g. "Kelas 1", "Angkatan 1")
  const getShortClassLabel = (className: string, category: string) => {
    if (category === "SMA") return className.replace("SMA ", "");
    if (category === "MTI") return className.replace("MTI - ", "");
    if (category === "Marwah") return className.replace("Marwah - ", "");
    if (category === "SD") return className.replace("SD ", "");
    return className;
  };

  // Export Excel Rekap Buku Kelas
  const handleExportClassMatrix = () => {
    const exportRows = classMatrixData.map(row => {
      const obj: any = {
        "Nama Siswa": row.student.name,
        "NISN / ID": row.student.nomorInduk || row.student.username || "-",
        "Kelas": selectedClass
      };

      row.bookDetails.forEach(bd => {
        let label = "Belum Diberikan";
        if (bd.statusKey === "lunas_transfer") label = "Lunas (Transfer)";
        else if (bd.statusKey === "lunas_cash") label = "Lunas (Cash)";
        else if (bd.statusKey === "diberikan_belum_lunas") label = "Diterima (Belum Lunas)";
        else if (bd.statusKey === "bebas") label = "Bebas Biaya";

        obj[`${bd.bookName} (Rp ${bd.bookPrice.toLocaleString("id-ID")})`] = label;
      });

      obj["Total Buku Diterima"] = `${row.totalBooksDelivered} / ${row.totalCurriculumBooks}`;
      obj["Total Tagihan (Rp)"] = row.totalAssignedAmount;
      obj["Sudah Dibayar (Rp)"] = row.totalPaidAmount;
      obj["Kekurangan / Sisa (Rp)"] = row.remainingDebt;
      obj["Status Pelunasan"] = row.isFullySettled ? "LUNAS" : row.totalPaidAmount > 0 ? "SEBAGIAN" : "BELUM BAYAR";

      return obj;
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Buku_${selectedClass.replace(/[^a-zA-Z0-9]/g, "_")}`);
    XLSX.writeFile(wb, `Rekap_Buku_Keuangan_${selectedClass}_${getWIBDateString()}.xlsx`);
  };

  // =========================================================================
  // SLIDE-OVER DRAWER ACTION HANDLERS
  // =========================================================================
  const openStudentDrawer = (student: any) => {
    setSelectedDrawerStudent(student);
    setIsDrawerOpen(true);
    setDrawerActiveSubTab("buku");
    setDrawerPayNominal("");
    setDrawerPayNotes("");
  };

  const closeStudentDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedDrawerStudent(null);
  };

  const studentDrawerInvoices = useMemo(() => {
    if (!selectedDrawerStudent) return [];
    return allInvoices.filter(i => i.studentId === selectedDrawerStudent.id);
  }, [selectedDrawerStudent, allInvoices]);

  const studentDrawerSummary = useMemo(() => {
    if (!selectedDrawerStudent) return { totalBill: 0, totalPaid: 0, debt: 0 };
    const totalBill = studentDrawerInvoices.filter(i => i.status !== "Estimasi").reduce((sum, i) => sum + (i.amount || 0), 0);
    const totalPaid = studentDrawerInvoices.filter(i => i.status === "Lunas").reduce((sum, i) => sum + (i.amount || 0), 0);
    const debt = Math.max(0, totalBill - totalPaid);
    return { totalBill, totalPaid, debt };
  }, [studentDrawerInvoices, selectedDrawerStudent]);

  // Drawer: Quick Single Pay Invoice
  const handleDrawerPaySingleInvoice = async (invoiceId: string, method: "transfer" | "cash") => {
    const db = getDb();
    if (!db) return;
    try {
      const nowWibDate = getWIBDateString();
      await updateDoc(doc(db, "invoices", invoiceId), {
        status: "Lunas",
        paidDate: nowWibDate,
        paymentMethod: method,
        distributionStatus: "sudah_diterima"
      });
      setAllInvoices(prev => prev.map(i => i.id === invoiceId ? {
        ...i,
        status: "Lunas",
        paidDate: nowWibDate,
        paymentMethod: method,
        distributionStatus: "sudah_diterima"
      } : i));
    } catch (e: any) {
      alert("Gagal update pembayaran: " + e.message);
    }
  };

  // Drawer: Create Custom Invoice (SPP, Seragam, dll)
  const handleDrawerCreateCustomInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDrawerStudent) return;
    const db = getDb();
    if (!db) return;

    try {
      const payload: Invoice = {
        studentId: selectedDrawerStudent.id,
        studentName: selectedDrawerStudent.name,
        className: selectedDrawerStudent.className || selectedClass,
        type: drawerCustomItemType,
        itemName: drawerCustomItemName.trim(),
        amount: parseInt(drawerCustomItemAmount) || 0,
        status: "Aktif",
        timestamp: Date.now()
      };
      const ref = await addDoc(collection(db, "invoices"), payload);
      setAllInvoices([{ id: ref.id, ...payload }, ...allInvoices]);
      setDrawerCustomItemName("");
      setDrawerCustomItemAmount("");
      alert("Tagihan berhasil ditambahkan ke profil siswa!");
    } catch (err: any) {
      alert("Gagal menambah tagihan: " + err.message);
    }
  };

  // =========================================================================
  // TAB 2: MASTER KITAB FILTER & SORTING
  // =========================================================================
  const masterBooksList = useMemo(() => {
    return inventory.filter(i => i.category === "Buku").map(b => {
      const targetClass = b.allocationValue || "";
      const classStudentsCount = students.filter(s => s.className === targetClass).length;
      
      const matchingInvs = allInvoices.filter(inv => 
        inv.type === "Buku" && (inv.inventoryId === b.id || inv.itemName.includes(b.name))
      );

      const totalDeliveredCount = matchingInvs.filter(i => i.distributionStatus === "sudah_diterima").length;
      const totalPaidCount = matchingInvs.filter(i => i.status === "Lunas").length;
      const totalPaidAmount = matchingInvs.filter(i => i.status === "Lunas").reduce((sum, curr) => sum + curr.amount, 0);

      return {
        ...b,
        targetClass,
        classStudentsCount,
        totalDeliveredCount,
        totalPaidCount,
        totalPaidAmount
      };
    });
  }, [inventory, students, allInvoices]);

  const filteredMasterBooks = useMemo(() => {
    return masterBooksList.filter(b => {
      const matchCat = bookCategoryFilter !== "ALL" ? (b.brand === bookCategoryFilter) : true;
      const matchCls = bookClassFilter !== "ALL" ? (b.allocationValue === bookClassFilter) : true;
      const matchSearch = bookSearch ? (
        b.name.toLowerCase().includes(bookSearch.toLowerCase()) || 
        (b.subCategory || "").toLowerCase().includes(bookSearch.toLowerCase()) ||
        (b.variant || "").toLowerCase().includes(bookSearch.toLowerCase())
      ) : true;

      return matchCat && matchCls && matchSearch;
    }).sort((a, b) => {
      let valA: any = a.name;
      let valB: any = b.name;

      if (bookSortBy === "price") {
        valA = a.price || 0;
        valB = b.price || 0;
      } else if (bookSortBy === "stock") {
        valA = a.quantity || 0;
        valB = b.quantity || 0;
      } else if (bookSortBy === "class") {
        valA = a.allocationValue || "";
        valB = b.allocationValue || "";
      }

      if (valA < valB) return bookSortDir === "asc" ? -1 : 1;
      if (valA > valB) return bookSortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [masterBooksList, bookCategoryFilter, bookClassFilter, bookSearch, bookSortBy, bookSortDir]);

  // =========================================================================
  // TAB 3: PROCUREMENT / FORECASTING CALCULATOR
  // =========================================================================
  const procurementTable = useMemo(() => {
    return inventory.filter(i => i.category === "Buku").map(book => {
      const targetClass = book.allocationValue || "";
      const targetCategory = book.brand || "";

      // Count students in that target class
      const targetStudents = students.filter(s => {
        if (!targetClass) return s.category === targetCategory;
        return s.className === targetClass || normalizeClassName(s.className || "") === normalizeClassName(targetClass);
      });

      const studentCount = targetStudents.length;
      const availableStock = book.quantity || 0;
      const deficit = Math.max(0, studentCount - availableStock);
      const isDeficit = deficit > 0;
      const estimatedCost = deficit * (book.price || 0);

      return {
        book,
        targetClass: targetClass || `${targetCategory} (Semua)`,
        targetCategory,
        studentCount,
        availableStock,
        deficit,
        isDeficit,
        estimatedCost
      };
    }).filter(row => {
      const matchCat = procurementCategoryFilter === "ALL" || row.targetCategory === procurementCategoryFilter;
      const matchDeficit = !procurementOnlyDeficit || row.isDeficit;
      return matchCat && matchDeficit;
    });
  }, [inventory, students, procurementCategoryFilter, procurementOnlyDeficit]);

  // Export Procurement Excel
  const handleExportProcurement = () => {
    const exportRows = procurementTable.map((row, idx) => ({
      "No": idx + 1,
      "Judul Kitab / Buku": row.book.name,
      "Jenjang / Kelas": row.targetClass,
      "Penerbit / Edisi": row.book.variant || "-",
      "Jumlah Siswa (Kebutuhan)": row.studentCount,
      "Stok Tersedia di Gudang": row.availableStock,
      "Jumlah Yang Perlu Dipesan (Defisit)": row.deficit,
      "Estimasi Harga Satuan (Rp)": row.book.price || 0,
      "Estimasi Total Biaya (Rp)": row.estimatedCost,
      "Status Pengadaan": row.isDeficit ? "PERLU CETAK / BELI" : "STOK AMAN"
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Daftar_Pesanan_Buku");
    XLSX.writeFile(wb, `Pengadaan_Buku_Sahil_${getWIBDateString()}.xlsx`);
  };

  // Copy WhatsApp Format
  const handleCopyWhatsAppProcurement = () => {
    const deficitItems = procurementTable.filter(r => r.isDeficit);
    if (deficitItems.length === 0) {
      alert("Alhamdulillah! Seluruh stok buku saat ini aman (tidak ada defisit).");
      return;
    }

    let text = `*📋 DAFTAR KEBUTUHAN PENGADAAN BUKU SAHIL*\nTanggal: ${new Date().toLocaleDateString("id-ID")}\n\n`;
    deficitItems.forEach((r, idx) => {
      text += `${idx + 1}. *${r.book.name}* (${r.targetClass})\n   - Butuh: ${r.studentCount} pcs | Stok: ${r.availableStock} pcs ➔ *Pesan: ${r.deficit} pcs*\n`;
    });

    const totalOrder = deficitItems.reduce((sum, r) => sum + r.deficit, 0);
    const totalEst = deficitItems.reduce((sum, r) => sum + r.estimatedCost, 0);
    text += `\n*Total Pesanan:* ${totalOrder} eksemplar\n*Estimasi Biaya:* Rp ${totalEst.toLocaleString("id-ID")}`;

    navigator.clipboard.writeText(text);
    alert("Format pesanan WhatsApp berhasil disalin ke clipboard!");
  };

  // =========================================================================
  // TAB 4: SPP & KAS SISWA
  // =========================================================================
  const sppStudentsList = useMemo(() => {
    return students.filter(s => {
      const matchCat = sppFilterCategory === "ALL" || s.category === sppFilterCategory;
      const matchClass = sppFilterClass === "ALL" || s.className === sppFilterClass;
      const matchSearch = sppSearch ? s.name.toLowerCase().includes(sppSearch.toLowerCase()) : true;
      return matchCat && matchClass && matchSearch;
    }).map(student => {
      const studentInvs = allInvoices.filter(i => i.studentId === student.id);
      const sppInvs = studentInvs.filter(i => i.type === "SPP");
      
      const currentMonthSpp = sppInvs.find(i => i.itemName.toLowerCase().includes(sppFilterMonth.toLowerCase()));
      const isPaid = currentMonthSpp?.status === "Lunas";

      return {
        student,
        currentMonthSpp,
        isPaid,
        totalUnpaidInvoices: studentInvs.filter(i => i.status === "Aktif").length
      };
    });
  }, [students, allInvoices, sppFilterCategory, sppFilterClass, sppFilterMonth, sppSearch]);

  // =========================================================================
  // TAB 5: SARPRAS & ASET LEMBAGA
  // =========================================================================
  const sarprasItemsList = useMemo(() => {
    return inventory.filter(i => i.category === "Sarpras").filter(s => {
      if (!sarprasSearch) return true;
      const q = sarprasSearch.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.itemCode || "").toLowerCase().includes(q) ||
        (s.allocationValue || "").toLowerCase().includes(q) ||
        (s.variant || "").toLowerCase().includes(q)
      );
    });
  }, [inventory, sarprasSearch]);

  // =========================================================================
  // HANDLERS TAB INVOICE & KWITANSI SISWA
  // =========================================================================
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const db = getDb();
    if (!db) return;
    if (!invoiceStudentId) {
      alert("Pilih siswa terlebih dahulu.");
      return;
    }
    const numAmount = Number(invoiceAmount.replace(/[^0-9]/g, ""));
    if (!numAmount || numAmount <= 0) {
      alert("Masukkan nominal pembayaran yang valid.");
      return;
    }

    const selectedStudent = students.find(s => s.id === invoiceStudentId);
    if (!selectedStudent) {
      alert("Data siswa tidak ditemukan.");
      return;
    }

    setIsSubmittingInvoice(true);
    try {
      const invNum = invoiceCustomNumber || `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
      const title = invoiceItemName || `${invoiceCategory} - ${selectedStudent.name || "Siswa"}`;

      const newInvData = {
        invoiceNumber: invNum,
        studentId: selectedStudent.id,
        studentName: selectedStudent.name || selectedStudent.fullName || "Siswa",
        className: selectedStudent.className || selectedStudent.kelas || "Umum",
        type: invoiceCategory,
        itemName: title,
        amount: numAmount,
        status: invoiceStatus,
        method: invoicePaymentMethod,
        date: invoiceDate || getWIBDateString(),
        paidAt: invoiceStatus === "Lunas" ? (invoiceDate || getWIBDateString()) : null,
        createdAt: Date.now(),
        notes: invoiceNotes || "",
        createdBy: user?.name || user?.email || "Admin",
      };

      const docRef = await addDoc(collection(db, "invoices"), newInvData);
      const createdObj = { id: docRef.id, ...newInvData };

      setAllInvoices(prev => [createdObj as any, ...prev]);
      setActivePreviewInvoice(createdObj);
      setInvoiceToast("Invoice berhasil diterbitkan dan tersimpan!");
      setTimeout(() => setInvoiceToast(null), 4000);

      // Reset Form fields
      setInvoiceItemName("");
      setInvoiceAmount("");
      setInvoiceNotes("");
      setInvoiceCustomNumber("");
    } catch (err) {
      console.error("Gagal membuat invoice:", err);
      alert("Gagal menerbitkan invoice. Silakan coba kembali.");
    } finally {
      setIsSubmittingInvoice(false);
    }
  };

  const generateInvoiceWaText = (inv: any) => {
    const statusText = inv.status === "Lunas" ? "✅ LUNAS" : "⏳ MENUNGGU PEMBAYARAN";
    const methodText = inv.method === "transfer" ? "Transfer Bank" : inv.method === "cash" ? "Tunai / Kas" : "QRIS / Online";
    const dateText = inv.date || getWIBDateString();
    
    return `*BUKTI INVOICE PEMBAYARAN SISWA*\n*PORTAL BELAJAR SAHIL*\n----------------------------------------\nNo. Invoice : *#${inv.invoiceNumber || inv.id?.slice(0, 8)}*\nNama Siswa  : *${inv.studentName}*\nKelas       : ${inv.className || "-"}\nTanggal     : ${dateText}\n\n*RINCIAN PEMBAYARAN*\nPos / Item  : ${inv.itemName || inv.type || "Pembayaran"}\nNominal     : *${formatRupiah(inv.amount)}*\nMetode      : ${methodText}\nStatus      : *${statusText}*\n${inv.notes ? `Catatan     : ${inv.notes}\n` : ""}----------------------------------------\n_Jazakumullahu khayran wa barakallahu fiikum._\n*Bagian Keuangan & Administrasi Sahil*`;
  };

  const handleCopyInvoiceWa = (inv: any) => {
    const text = generateInvoiceWaText(inv);
    navigator.clipboard.writeText(text);
    setInvoiceToast(`Teks WhatsApp invoice #${inv.invoiceNumber || inv.id?.slice(0, 8)} berhasil disalin!`);
    setTimeout(() => setInvoiceToast(null), 4000);
  };

  const handleSendInvoiceWa = (inv: any) => {
    const text = generateInvoiceWaText(inv);
    const matchedStudent = students.find(s => s.id === inv.studentId);
    const phone = matchedStudent?.phone || matchedStudent?.noHp || matchedStudent?.whatsapp || matchedStudent?.parentPhone;
    
    if (phone) {
      const cleanPhone = String(phone).replace(/[^0-9]/g, "").replace(/^0/, "62");
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, "_blank");
    } else {
      navigator.clipboard.writeText(text);
      setInvoiceToast("Nomor HP tidak ditemukan. Teks invoice telah disalin ke clipboard.");
      setTimeout(() => setInvoiceToast(null), 4000);
    }
  };

  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handlePrintInvoice = (inv: any) => {
    setActivePreviewInvoice(inv);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const handleDownloadInvoicePdf = async (inv?: any) => {
    const targetInv = inv || activePreviewInvoice;
    if (!targetInv) return;

    if (!activePreviewInvoice || activePreviewInvoice.id !== targetInv.id) {
      setActivePreviewInvoice(targetInv);
    }
    setDownloadingPdf(true);
    try {
      // Delay to let DOM render targetInv if it was just changed
      await new Promise((res) => setTimeout(res, 250));
      const element = document.getElementById("printable-invoice");
      if (!element) {
        setInvoiceToast("Elemen invoice tidak ditemukan.");
        setTimeout(() => setInvoiceToast(null), 3000);
        return;
      }

      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = 210; // mm (A4)
      const margin = 12; // mm
      const contentWidth = pageWidth - margin * 2;
      const contentHeight = (canvas.height * contentWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", margin, margin, contentWidth, contentHeight);

      const cleanStudent = (targetInv.studentName || "Siswa").replace(/[^a-zA-Z0-9_-]/g, "_");
      const invNum = targetInv.invoiceNumber || targetInv.id?.slice(0, 8) || "INV";
      const fileName = `Invoice_${invNum}_${cleanStudent}.pdf`;

      pdf.save(fileName);
      setInvoiceToast(`Invoice berhasil diunduh: ${fileName}`);
      setTimeout(() => setInvoiceToast(null), 4000);
    } catch (err) {
      console.error("Gagal mengunduh invoice PDF:", err);
      setInvoiceToast("Gagal mengunduh invoice via PDF.");
      setTimeout(() => setInvoiceToast(null), 3000);
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-m3-error font-semibold">Akses ditolak. Khusus Admin.</div>;
  }

  return (
    <div className="space-y-6 pb-20 max-w-[1700px] mx-auto">
      {/* Toast Notification */}
      {invoiceToast && (
        <div className="fixed bottom-6 right-6 z-[300] bg-mti-navy text-white px-4 py-3 rounded-xl shadow-m3-3 border border-m3-outline flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-m3-secondaryContainer shrink-0" />
          <span>{invoiceToast}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1. TOP HEADER & ALL-IN-ONE COMMAND CENTER TITLE */}
      {/* ===================================================================== */}
      <div className="bg-m3-surface rounded-2xl p-6 sm:p-8 shadow-m3-1 border border-m3-outline relative overflow-hidden transition-colors">
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline rounded-full text-xs font-semibold flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" /> Keuangan &amp; Logistik
              </span>
              <span className="px-3 py-1 bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline rounded-full text-xs font-semibold">
                TA Aktif
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-m3-onSurface flex items-center gap-3">
              Keuangan &amp; Logistik
            </h1>
            <p className="text-m3-onSurfaceVariant text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
              Pusat kendali stok kitab, invoice siswa, kas SPP, dan aset sarpras.
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => openAddBookModal()}
              className="bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary font-semibold px-4 py-2.5 rounded-xl shadow-m3-1 transition flex items-center gap-2 text-xs sm:text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Kitab
            </button>
            <button
              onClick={openAddSarprasModal}
              className="bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold px-4 py-2.5 rounded-xl shadow-m3-1 transition flex items-center gap-2 text-xs sm:text-sm cursor-pointer"
            >
              <Boxes className="w-4 h-4" /> Tambah Sarpras
            </button>
          </div>
        </div>

        {/* Real-Time KPI Cards Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-m3-outline">
          <div className="bg-m3-surfaceLow border border-m3-outline p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant block">Total Siswa</span>
            <div className="text-2xl font-bold text-m3-onSurface mt-1 flex items-baseline gap-1.5 tabular-nums">
              {globalKPI.totalStudentsCount} <span className="text-xs font-medium text-m3-onSurfaceVariant">orang</span>
            </div>
          </div>

          <div className="bg-m3-primaryContainer/50 border border-m3-outline p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-m3-onPrimaryContainer block">Judul Kitab</span>
            <div className="text-2xl font-bold text-m3-onPrimaryContainer mt-1 flex items-baseline gap-1.5 tabular-nums">
              {globalKPI.totalBookTitles} <span className="text-xs font-medium text-m3-onPrimaryContainer/80">judul</span>
            </div>
          </div>

          <div className="bg-m3-secondaryContainer/60 border border-m3-outline p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-m3-onSecondaryContainer block">Stok Fisik Buku</span>
            <div className="text-2xl font-bold text-m3-onSecondaryContainer mt-1 flex items-baseline gap-1.5 tabular-nums">
              {globalKPI.totalPhysicalBooks} <span className="text-xs font-medium text-m3-onSecondaryContainer/80">pcs</span>
            </div>
          </div>

          <div className="bg-m3-secondaryContainer/60 border border-m3-outline p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-m3-onSecondaryContainer block">Kas Masuk</span>
            <div className="text-lg font-bold text-m3-onSecondaryContainer mt-1 truncate tabular-nums">
              Rp {globalKPI.totalCashIn.toLocaleString("id-ID")}
            </div>
          </div>

          <div className="bg-m3-tertiaryContainer/60 border border-m3-outline p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-m3-onTertiaryContainer flex items-center gap-1">
              <Clock className="w-3 h-3 text-m3-tertiary shrink-0" /> Piutang
            </span>
            <div className="text-lg font-bold text-m3-onTertiaryContainer mt-1 truncate tabular-nums">
              Rp {globalKPI.totalPendingDebt.toLocaleString("id-ID")}
            </div>
          </div>

          <div className="bg-m3-surfaceLow border border-m3-outline p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-m3-onSurfaceVariant block">Aset Sarpras</span>
            <div className="text-2xl font-bold text-m3-onSurface mt-1 flex items-baseline gap-1.5 tabular-nums">
              {globalKPI.totalSarprasUnits} <span className="text-xs font-medium text-m3-onSurfaceVariant">unit</span>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. UNIFIED WORKSPACE TABS */}
      {/* ===================================================================== */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-m3-surfaceLow rounded-xl border border-m3-outline w-fit transition-colors">
        <button
          onClick={() => setActiveTab("buat_invoice")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "buat_invoice"
              ? "bg-m3-surface text-m3-secondary shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <FileText className="w-4 h-4 text-m3-secondary" /> Buat Invoice
        </button>

        <button
          onClick={() => setActiveTab("matriks_kelas")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "matriks_kelas"
              ? "bg-m3-surface text-m3-primary shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <Layers className="w-4 h-4 text-m3-primary" /> Matriks Distribusi
        </button>

        <button
          onClick={() => setActiveTab("master_kitab")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "master_kitab"
              ? "bg-m3-surface text-m3-secondary shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <BookOpen className="w-4 h-4 text-m3-secondary" /> Master Kitab
        </button>

        <button
          onClick={() => setActiveTab("procurement")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "procurement"
              ? "bg-m3-surface text-m3-tertiary shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <ShoppingBag className="w-4 h-4 text-m3-tertiary" /> Pengadaan
          {globalKPI.criticalStockBooksCount > 0 && (
            <span className="px-1.5 py-0.5 bg-m3-error text-white text-[10px] rounded-full font-bold tabular-nums">
              {globalKPI.criticalStockBooksCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("spp_kas")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "spp_kas"
              ? "bg-m3-surface text-m3-primary shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <Wallet className="w-4 h-4 text-m3-primary" /> Kas &amp; SPP
        </button>

        <button
          onClick={() => setActiveTab("sarpras")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "sarpras"
              ? "bg-m3-surface text-m3-onSurface shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <Boxes className="w-4 h-4 text-m3-primary" /> Aset Sarpras
        </button>

        <button
          onClick={() => setActiveTab("dashboard")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "dashboard"
              ? "bg-m3-surface text-m3-onSurface shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <BarChart3 className="w-4 h-4 text-m3-onSurfaceVariant" /> Grafik Analitik
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "settings"
              ? "bg-m3-surface text-m3-onSurface shadow-m3-1 border border-m3-outline"
              : "text-m3-onSurfaceVariant hover:text-m3-onSurface hover:bg-m3-surface/60"
          }`}
        >
          <Settings className="w-4 h-4 text-m3-onSurfaceVariant" /> Pengaturan
        </button>
      </div>

      {/* ===================================================================== */}
      {/* 3. TAB CONTENT 1: MATRIKS KONTROL KELAS & SISWA */}
      {/* ===================================================================== */}
      {activeTab === "matriks_kelas" && (
        <div className="space-y-6">
          
          {/* Top Category & Class Selector Bar */}
          <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 space-y-4 transition-colors">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              
              {/* Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-xs font-semibold text-m3-onSurfaceVariant mr-1">Jenjang:</span>
                {["SMA", "MTI", "Marwah"].map(cat => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      const classList = getClassesForCategory(cat);
                      setSelectedClass(classList[0] || "");
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-mti-navy text-white shadow-m3-1"
                        : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:text-m3-onSurface border border-m3-outline"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Action Buttons Right */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openAddBookModal(selectedCategory, selectedClass)}
                  className="px-3.5 py-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline hover:opacity-90 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Kitab Kelas Ini
                </button>
                <button
                  onClick={handleBatchDeliverAllBooksToClass}
                  className="px-3.5 py-2 bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-outline hover:opacity-90 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <PackageCheck className="w-3.5 h-3.5" /> Bagikan Seluruh Buku ke Kelas
                </button>
                <button
                  onClick={handleExportClassMatrix}
                  className="px-3.5 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline hover:bg-m3-surface font-semibold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Excel
                </button>
              </div>
            </div>

            {/* Class Pills */}
            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-m3-outline">
              <span className="text-xs font-semibold text-m3-onSurfaceVariant mr-1">Pilih Kelas:</span>
              {getClassesForCategory(selectedCategory).map(cls => (
                <button
                  key={cls}
                  onClick={() => setSelectedClass(cls)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    selectedClass === cls
                      ? "bg-mti-navy text-white shadow-m3-1"
                      : "bg-m3-surfaceLow text-m3-onSurfaceVariant hover:text-m3-onSurface border border-m3-outline"
                  }`}
                >
                  {getShortClassLabel(cls, selectedCategory)}
                </button>
              ))}
            </div>
          </div>

          {/* Pre-Stocking Alert Banner if Deficit exists */}
          {stockReadinessAlerts.length > 0 && (
            <div className="bg-m3-tertiaryContainer/60 border border-m3-outline rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-m3-tertiary shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-m3-onTertiaryContainer text-sm">Peringatan Kesiapan Stok ({selectedClass})</h4>
                  <p className="text-m3-onTertiaryContainer/90 text-xs mt-0.5 tabular-nums">
                    Terdapat {stockReadinessAlerts.length} judul buku dengan stok gudang kurang dari jumlah siswa ({classStudents.length} siswa).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("procurement")}
                  className="px-3 py-1.5 bg-m3-tertiary hover:opacity-90 text-m3-onTertiary text-xs font-semibold rounded-lg shadow-m3-1 flex items-center gap-1.5 cursor-pointer"
                >
                  Buka Kalkulator Pengadaan
                </button>
              </div>
            </div>
          )}

          {/* Books in Class Banner */}
          {showPriceListBanner && (
            <div className="bg-mti-navy text-white rounded-2xl p-5 shadow-m3-1 border border-m3-outline">
              <div className="flex justify-between items-center mb-3 gap-2">
                <div className="flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-m3-secondaryContainer shrink-0" />
                  <span className="text-xs font-semibold text-white/85 tabular-nums">
                    Paket Buku Wajib {selectedClass} ({classCurriculumBooks.length} Judul)
                  </span>
                </div>
                <div className="text-sm font-bold text-m3-secondaryContainer tabular-nums">
                  Total Paket: Rp {totalClassPackagePrice.toLocaleString("id-ID")}
                </div>
              </div>

              {classCurriculumBooks.length === 0 ? (
                <div className="text-xs text-white/70 py-2">
                  Belum ada buku yang didaftarkan untuk kelas ini. Gunakan tombol Tambah Kitab Kelas Ini di atas.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {classCurriculumBooks.map(b => (
                    <div key={b.id} className="bg-white/10 border border-white/15 rounded-xl p-3 flex justify-between items-center gap-2">
                      <div className="truncate">
                        <div className="font-semibold text-xs text-white truncate">{b.name}</div>
                        <div className="text-[11px] text-m3-secondaryContainer font-medium mt-0.5 tabular-nums">
                          Rp {(b.price || 0).toLocaleString("id-ID")}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold block tabular-nums ${
                          (b.quantity || 0) < classStudents.length ? 'bg-m3-errorContainer text-m3-onErrorContainer' : 'bg-m3-secondaryContainer text-m3-onSecondaryContainer'
                        }`}>
                          Stok: {b.quantity || 0}
                        </span>
                        <button
                          onClick={() => handleQuickRestock(b.id!, 10)}
                          className="text-[10px] text-m3-primaryContainer hover:underline font-semibold mt-1 block ml-auto cursor-pointer tabular-nums"
                        >
                          +10 pcs
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-m3-onSurfaceVariant" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Cari siswa di kelas ini..."
                className="w-full pl-10 pr-4 py-2 border border-m3-outline rounded-xl text-base sm:text-xs outline-none focus:border-m3-primary bg-m3-surface text-m3-onSurface"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-m3-onSurfaceVariant">Filter Status:</span>
              <select
                value={filterPaymentStatus}
                onChange={(e: any) => setFilterPaymentStatus(e.target.value)}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surface outline-none focus:border-m3-primary text-m3-onSurface cursor-pointer"
              >
                <option value="ALL">Semua Siswa ({classStudents.length})</option>
                <option value="KURANG">Masih Ada Tagihan</option>
                <option value="LUNAS">Sudah Lunas</option>
                <option value="BELUM_TERIMA">Buku Belum Lengkap</option>
              </select>
            </div>
          </div>

          {/* The Main Matrix Table */}
          <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline text-[11px]">
                    <th className="p-3.5 sticky left-0 bg-mti-navy z-20 min-w-[200px]">Nama Siswa</th>
                    {classCurriculumBooks.map(b => (
                      <th key={b.id} className="p-3.5 text-center min-w-[140px] border-l border-white/15 font-semibold">
                        <div className="truncate max-w-[130px] mx-auto" title={b.name}>{b.name}</div>
                        <div className="text-[10px] text-m3-secondaryContainer font-mono mt-0.5 tabular-nums">
                          Rp {(b.price || 0).toLocaleString("id-ID")}
                        </div>
                      </th>
                    ))}
                    <th className="p-3.5 text-center min-w-[110px] border-l border-white/15">Total Biaya</th>
                    <th className="p-3.5 text-center min-w-[110px] border-l border-white/15 text-m3-secondaryContainer">Terbayar</th>
                    <th className="p-3.5 text-center min-w-[110px] border-l border-white/15 text-m3-tertiaryContainer">Sisa Tagihan</th>
                    <th className="p-3.5 text-center min-w-[140px] border-l border-white/15 sticky right-0 bg-mti-navy z-20">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {classMatrixData.length === 0 ? (
                    <tr>
                      <td colSpan={classCurriculumBooks.length + 5} className="p-12 text-center text-m3-onSurfaceVariant">
                        Tidak ada siswa yang cocok di kelas ini.
                      </td>
                    </tr>
                  ) : (
                    classMatrixData.map(row => (
                      <tr key={row.student.id} className="hover:bg-m3-surfaceLow transition">
                        
                        {/* Student Name & NIS */}
                        <td className="p-3.5 sticky left-0 bg-m3-surface hover:bg-m3-surfaceLow z-10 font-semibold text-m3-onSurface border-r border-m3-outline">
                          <button
                            onClick={() => openStudentDrawer(row.student)}
                            className="text-left group flex items-start gap-2 cursor-pointer"
                          >
                            <div>
                              <span className="group-hover:text-m3-primary transition block text-xs">
                                {row.student.name}
                              </span>
                              <span className="text-[10px] font-normal text-m3-onSurfaceVariant tabular-nums">
                                {row.student.nomorInduk || row.student.username || "NIS: -"}
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-m3-onSurfaceVariant group-hover:text-m3-primary opacity-0 group-hover:opacity-100 transition mt-0.5" />
                          </button>
                        </td>

                        {/* Interactive Book Badges */}
                        {row.bookDetails.map((bd, idx) => {
                          const originalBook = classCurriculumBooks[idx];
                          return (
                            <td key={bd.bookId} className="p-2 text-center border-l border-m3-outline">
                              {bd.statusKey === "lunas_transfer" || bd.statusKey === "lunas_cash" ? (
                                <button
                                  onClick={() => handleSetStudentBookStatus(row.student, originalBook, "diberikan_belum_lunas")}
                                  className="px-2.5 py-1 bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline rounded-lg text-[10px] font-semibold hover:opacity-90 transition w-full cursor-pointer"
                                  title="Klik untuk ubah ke Belum Lunas"
                                >
                                  Lunas ({bd.statusKey === 'lunas_cash' ? 'Cash' : 'Trf'})
                                </button>
                              ) : bd.statusKey === "diberikan_belum_lunas" ? (
                                <button
                                  onClick={() => handleSetStudentBookStatus(row.student, originalBook, "lunas_transfer")}
                                  className="px-2.5 py-1 bg-m3-tertiaryContainer text-m3-onTertiaryContainer border border-m3-outline rounded-lg text-[10px] font-semibold hover:opacity-90 transition w-full cursor-pointer"
                                  title="Buku sudah diserahkan tapi belum bayar. Klik untuk tandai Lunas."
                                >
                                  Diterima (Belum)
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleSetStudentBookStatus(row.student, originalBook, "diberikan_belum_lunas")}
                                  className="px-2.5 py-1 bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline rounded-lg text-[10px] font-medium hover:bg-m3-primaryContainer hover:text-m3-onPrimaryContainer transition w-full cursor-pointer"
                                  title="Klik untuk serahkan buku ke siswa"
                                >
                                  + Berikan Buku
                                </button>
                              )}
                            </td>
                          );
                        })}

                        {/* Summary Columns */}
                        <td className="p-3 text-center border-l border-m3-outline font-mono text-m3-onSurface font-semibold tabular-nums">
                          {row.totalAssignedAmount > 0 ? `Rp ${row.totalAssignedAmount.toLocaleString("id-ID")}` : <span className="text-m3-onSurfaceVariant font-normal">Rp 0</span>}
                        </td>

                        <td className="p-3 text-center border-l border-m3-outline font-mono text-m3-secondary font-semibold bg-m3-secondaryContainer/20 tabular-nums">
                          {row.totalPaidAmount > 0 ? `Rp ${row.totalPaidAmount.toLocaleString("id-ID")}` : <span className="text-m3-onSurfaceVariant font-normal">Rp 0</span>}
                        </td>

                        <td className="p-3 text-center border-l border-m3-outline font-mono font-semibold tabular-nums">
                          {row.remainingDebt > 0 ? (
                            <span className="text-m3-onTertiaryContainer bg-m3-tertiaryContainer px-2.5 py-1 rounded-lg border border-m3-outline text-[11px] font-semibold inline-block tabular-nums">
                              Rp {row.remainingDebt.toLocaleString("id-ID")}
                            </span>
                          ) : row.totalAssignedAmount > 0 ? (
                            <span className="text-m3-onSecondaryContainer bg-m3-secondaryContainer px-2.5 py-1 rounded-lg border border-m3-outline text-[10px] font-semibold inline-block">
                              LUNAS
                            </span>
                          ) : (
                            <span className="text-m3-onSurfaceVariant font-normal text-[11px]">Rp 0</span>
                          )}
                        </td>

                        {/* Quick Action Column */}
                        <td className="p-2.5 text-center border-l border-m3-outline sticky right-0 bg-m3-surface hover:bg-m3-surfaceLow z-10">
                          <div className="flex items-center justify-center gap-1.5">
                            {row.remainingDebt > 0 ? (
                              <button
                                onClick={() => handlePayAllBooksForStudent(row.student, "transfer")}
                                className="px-2.5 py-1 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary font-semibold rounded-lg text-[10px] transition flex items-center gap-1 cursor-pointer"
                                title="Lunaskan semua buku sekaligus"
                              >
                                <DollarSign className="w-3 h-3" /> Lunas
                              </button>
                            ) : null}
                            <button
                              onClick={() => openStudentDrawer(row.student)}
                              className="px-2.5 py-1 bg-m3-surfaceLow hover:bg-m3-primaryContainer hover:text-m3-onPrimaryContainer text-m3-onSurface border border-m3-outline font-semibold rounded-lg text-[10px] transition cursor-pointer"
                            >
                              Detail
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* 4. TAB CONTENT 2: STOK & MASTER BUKU */}
      {/* ===================================================================== */}
      {activeTab === "master_kitab" && (
        <div className="space-y-6">
          {/* Header Controls */}
          <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-3 text-m3-onSurfaceVariant" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Cari judul kitab / mapel..."
                  className="w-full pl-9 pr-4 py-2 border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl text-base sm:text-xs outline-none focus:border-m3-primary"
                />
              </div>

              <select
                value={bookCategoryFilter}
                onChange={(e) => setBookCategoryFilter(e.target.value)}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surface text-m3-onSurface cursor-pointer outline-none"
              >
                <option value="ALL">Semua Jenjang</option>
                {["SMA", "MTI", "Marwah"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={bookSortBy}
                onChange={(e: any) => setBookSortBy(e.target.value)}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surface text-m3-onSurface cursor-pointer outline-none"
              >
                <option value="class">Urutkan: Kelas</option>
                <option value="name">Urutkan: Judul Buku</option>
                <option value="price">Urutkan: Harga</option>
                <option value="stock">Urutkan: Sisa Stok</option>
              </select>
            </div>

            <button
              onClick={() => openAddBookModal()}
              className="bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary font-semibold px-4 py-2 rounded-xl text-xs shadow-m3-1 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Judul Baru
            </button>
          </div>

          {/* Book Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredMasterBooks.map(book => (
              <div key={book.id} className="bg-m3-surface rounded-2xl border border-m3-outline p-5 shadow-m3-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <span className="px-2.5 py-0.5 bg-m3-primaryContainer text-m3-onPrimaryContainer text-[10px] font-semibold rounded-md border border-m3-outline">
                      {book.brand || "Umum"} • {book.allocationValue || "Semua Kelas"}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                      (book.quantity || 0) <= 2 ? 'bg-m3-errorContainer text-m3-onErrorContainer' : 'bg-m3-secondaryContainer text-m3-onSecondaryContainer'
                    }`}>
                      Stok: {book.quantity || 0} pcs
                    </span>
                  </div>

                  <h3 className="font-semibold text-sm text-m3-onSurface leading-snug line-clamp-2" title={book.name}>
                    {book.name}
                  </h3>
                  {book.variant && <p className="text-xs text-m3-onSurfaceVariant mt-0.5">{book.variant}</p>}
                  
                  <div className="mt-4 pt-3 border-t border-m3-outline flex justify-between items-baseline">
                    <span className="text-xs text-m3-onSurfaceVariant font-medium">Harga Tagih Siswa:</span>
                    <span className="text-sm font-bold text-m3-secondary font-mono tabular-nums">
                      Rp {(book.price || 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-m3-outline space-y-3">
                  {/* Quick Restock Buttons */}
                  <div className="flex items-center justify-between text-xs text-m3-onSurfaceVariant">
                    <span className="text-[11px] font-semibold text-m3-onSurfaceVariant">Quick Restock:</span>
                    <div className="flex items-center gap-1">
                      {[5, 10, 25].map(n => (
                        <button
                          key={n}
                          onClick={() => handleQuickRestock(book.id!, n)}
                          className="px-2 py-0.5 bg-m3-surfaceLow hover:bg-m3-secondaryContainer hover:text-m3-onSecondaryContainer text-m3-onSurface text-[10px] font-semibold rounded border border-m3-outline transition cursor-pointer tabular-nums"
                        >
                          +{n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEditBookModal(book)}
                      className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary bg-m3-surfaceLow hover:bg-m3-primaryContainer/50 rounded-lg border border-m3-outline transition cursor-pointer"
                      title="Edit Buku"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteBook(book.id!, book.name)}
                      className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error bg-m3-surfaceLow hover:bg-m3-errorContainer/50 rounded-lg border border-m3-outline transition cursor-pointer"
                      title="Hapus Buku"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. TAB CONTENT 3: KALKULATOR PENGADAAN (PROCUREMENT) */}
      {/* ===================================================================== */}
      {activeTab === "procurement" && (
        <div className="space-y-6">
          {/* Top Controls */}
          <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-m3-onSurfaceVariant">Filter Jenjang:</span>
              <select
                value={procurementCategoryFilter}
                onChange={(e) => setProcurementCategoryFilter(e.target.value)}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surface text-m3-onSurface cursor-pointer"
              >
                <option value="ALL">Semua Jenjang</option>
                {["SMA", "MTI", "Marwah"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-m3-onSurface bg-m3-surfaceLow border border-m3-outline px-3 py-2 rounded-xl">
                <input
                  type="checkbox"
                  checked={procurementOnlyDeficit}
                  onChange={(e) => setProcurementOnlyDeficit(e.target.checked)}
                  className="rounded text-m3-tertiary"
                />
                Hanya Tampilkan Yang Kurang (Defisit)
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopyWhatsAppProcurement}
                className="px-3.5 py-2 bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline hover:opacity-90 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Salin Format WA Vendor
              </button>
              <button
                onClick={handleExportProcurement}
                className="px-3.5 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 shadow-m3-1 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export Excel Pesanan
              </button>
            </div>
          </div>

          {/* Table Procurement */}
          <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline text-[11px]">
                    <th className="p-3.5">No</th>
                    <th className="p-3.5">Judul Kitab / Buku</th>
                    <th className="p-3.5">Jenjang / Kelas</th>
                    <th className="p-3.5 text-center">Jumlah Siswa</th>
                    <th className="p-3.5 text-center">Stok Gudang</th>
                    <th className="p-3.5 text-center text-m3-tertiaryContainer">Kebutuhan Pesan</th>
                    <th className="p-3.5 text-right">Estimasi Modal (Rp)</th>
                    <th className="p-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {procurementTable.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-m3-onSurfaceVariant">
                        Tidak ada data pengadaan yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    procurementTable.map((row, idx) => (
                      <tr key={row.book.id} className="hover:bg-m3-surfaceLow transition">
                        <td className="p-3.5 text-m3-onSurfaceVariant tabular-nums">{idx + 1}</td>
                        <td className="p-3.5 font-semibold text-m3-onSurface">{row.book.name}</td>
                        <td className="p-3.5 text-m3-onSurfaceVariant font-medium">{row.targetClass}</td>
                        <td className="p-3.5 text-center font-semibold text-m3-onSurface tabular-nums">{row.studentCount} siswa</td>
                        <td className="p-3.5 text-center font-semibold text-m3-onSurface tabular-nums">{row.availableStock} pcs</td>
                        <td className="p-3.5 text-center">
                          {row.isDeficit ? (
                            <span className="px-2.5 py-1 bg-m3-errorContainer text-m3-onErrorContainer font-semibold rounded-lg border border-m3-outline tabular-nums">
                              Kurang {row.deficit} pcs
                            </span>
                          ) : (
                            <span className="text-m3-secondary font-semibold">Cukup</span>
                          )}
                        </td>
                        <td className="p-3.5 text-right font-mono font-semibold text-m3-onSurface tabular-nums">
                          Rp {row.estimatedCost.toLocaleString("id-ID")}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            row.isDeficit ? 'bg-m3-tertiaryContainer text-m3-onTertiaryContainer' : 'bg-m3-secondaryContainer text-m3-onSecondaryContainer'
                          }`}>
                            {row.isDeficit ? 'Perlu Order' : 'Aman'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. TAB CONTENT 4: SPP & KAS SISWA */}
      {/* ===================================================================== */}
      {activeTab === "spp_kas" && (
        <div className="space-y-6">
          <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-60">
                <Search className="w-4 h-4 absolute left-3 top-3 text-m3-onSurfaceVariant" />
                <input
                  type="text"
                  value={sppSearch}
                  onChange={(e) => setSppSearch(e.target.value)}
                  placeholder="Cari siswa..."
                  className="w-full pl-9 pr-4 py-2 border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl text-base sm:text-xs outline-none focus:border-m3-primary"
                />
              </div>

              <select
                value={sppFilterCategory}
                onChange={(e) => {
                  setSppFilterCategory(e.target.value);
                  setSppFilterClass("ALL");
                }}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surface text-m3-onSurface cursor-pointer"
              >
                {["SMA", "MTI", "Marwah"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={sppFilterClass}
                onChange={(e) => setSppFilterClass(e.target.value)}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-surface text-m3-onSurface cursor-pointer"
              >
                <option value="ALL">Semua Kelas</option>
                {getClassesForCategory(sppFilterCategory).map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>

              <select
                value={sppFilterMonth}
                onChange={(e) => setSppFilterMonth(e.target.value)}
                className="border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold bg-m3-primaryContainer text-m3-onPrimaryContainer cursor-pointer"
              >
                {["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"].map(m => (
                  <option key={m} value={m}>Bulan: {m}</option>
                ))}
              </select>
            </div>
          </div>

          {/* SPP Student Table */}
          <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline text-[11px]">
                    <th className="p-3.5">Nama Siswa</th>
                    <th className="p-3.5">Kelas</th>
                    <th className="p-3.5 text-center">Status SPP {sppFilterMonth}</th>
                    <th className="p-3.5 text-center">Tagihan Lain Menunggak</th>
                    <th className="p-3.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {sppStudentsList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-m3-onSurfaceVariant">Belum ada data siswa.</td>
                    </tr>
                  ) : (
                    sppStudentsList.map(row => (
                      <tr key={row.student.id} className="hover:bg-m3-surfaceLow transition">
                        <td className="p-3.5 font-semibold text-m3-onSurface">
                          {row.student.name}
                          <span className="block text-[10px] font-normal text-m3-onSurfaceVariant tabular-nums">{row.student.nomorInduk || "NIS: -"}</span>
                        </td>
                        <td className="p-3.5 text-m3-onSurfaceVariant font-medium">{row.student.className || "-"}</td>
                        <td className="p-3.5 text-center">
                          {row.isPaid ? (
                            <span className="px-2.5 py-1 bg-m3-secondaryContainer text-m3-onSecondaryContainer font-semibold rounded-lg border border-m3-outline">
                              LUNAS
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-m3-tertiaryContainer text-m3-onTertiaryContainer font-semibold rounded-lg border border-m3-outline">
                              BELUM BAYAR
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-center tabular-nums">
                          {row.totalUnpaidInvoices > 0 ? (
                            <span className="text-m3-error font-semibold">{row.totalUnpaidInvoices} item</span>
                          ) : (
                            <span className="text-m3-onSurfaceVariant">-</span>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          <button
                            onClick={() => openStudentDrawer(row.student)}
                            className="px-3 py-1 bg-m3-primaryContainer text-m3-onPrimaryContainer hover:opacity-90 font-semibold rounded-lg text-xs cursor-pointer"
                          >
                            Kelola Pembayaran
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 7. TAB CONTENT 5: SARPRAS & ASET LEMBAGA */}
      {/* ===================================================================== */}
      {activeTab === "sarpras" && (
        <div className="space-y-6">
          <div className="bg-m3-surface rounded-2xl p-5 border border-m3-outline shadow-m3-1 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-3 text-m3-onSurfaceVariant" />
              <input
                type="text"
                value={sarprasSearch}
                onChange={(e) => setSarprasSearch(e.target.value)}
                placeholder="Cari aset (nama / kode / ruangan)..."
                className="w-full pl-9 pr-4 py-2 border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl text-base sm:text-xs outline-none focus:border-m3-primary"
              />
            </div>

            <button
              onClick={openAddSarprasModal}
              className="bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold px-4 py-2 rounded-xl text-xs shadow-m3-1 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Aset Sarpras Baru
            </button>
          </div>

          <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline text-[11px]">
                    <th className="p-3.5">Kode Aset</th>
                    <th className="p-3.5">Nama Barang / Aset</th>
                    <th className="p-3.5">Lokasi / Ruangan</th>
                    <th className="p-3.5 text-center">Jumlah Unit</th>
                    <th className="p-3.5 text-center">Kondisi</th>
                    <th className="p-3.5">Catatan</th>
                    <th className="p-3.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {sarprasItemsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-m3-onSurfaceVariant">
                        Belum ada aset sarpras yang terdaftar.
                      </td>
                    </tr>
                  ) : (
                    sarprasItemsList.map(item => (
                      <tr key={item.id} className="hover:bg-m3-surfaceLow transition">
                        <td className="p-3.5 font-mono text-m3-primary font-semibold tabular-nums">{item.itemCode || "-"}</td>
                        <td className="p-3.5 font-semibold text-m3-onSurface">{item.name}</td>
                        <td className="p-3.5 text-m3-onSurfaceVariant font-medium">{item.allocationValue || "Gudang"}</td>
                        <td className="p-3.5 text-center font-semibold text-m3-onSurface tabular-nums">{item.quantity || 1} {item.unit || "unit"}</td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            item.variant === "Baik" ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer"
                          }`}>
                            {item.variant || "Baik"}
                          </span>
                        </td>
                        <td className="p-3.5 text-m3-onSurfaceVariant max-w-xs truncate">{item.notes || "-"}</td>
                        <td className="p-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openEditSarprasModal(item)}
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-primary bg-m3-surfaceLow rounded cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSarpras(item.id!, item.name)}
                              className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-error bg-m3-surfaceLow rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB CONTENT: PEMBUAT & MANAJEMEN INVOICE SISWA */}
      {/* ===================================================================== */}
      {activeTab === "buat_invoice" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* SISI KIRI (5 COLS): FORM PEMBUAT INVOICE */}
            <div className="lg:col-span-5 bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-m3-outline">
                <div className="w-9 h-9 rounded-xl bg-m3-secondaryContainer text-m3-onSecondaryContainer flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-m3-onSurface">
                    Buat Invoice Siswa
                  </h3>
                  <p className="text-xs text-m3-onSurfaceVariant">
                    Terbitkan invoice untuk SPP, kitab, seragam, atau pembayaran lain.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateInvoice} className="space-y-3.5">
                {/* 1. Pilih Siswa */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                    Pilih Siswa *
                  </label>
                  <select
                    value={invoiceStudentId}
                    onChange={(e) => {
                      setInvoiceStudentId(e.target.value);
                      const std = students.find(s => s.id === e.target.value);
                      if (std) {
                        setInvoiceItemName(`${invoiceCategory} - ${std.name || "Siswa"}`);
                      }
                    }}
                    required
                    className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3.5 py-2.5 text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary"
                  >
                    <option value="">-- Pilih Siswa ({students.length} Siswa) --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name || s.fullName} ({s.className || s.kelas || "Umum"})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Kategori Pos Pembayaran */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                      Kategori Pos *
                    </label>
                    <select
                      value={invoiceCategory}
                      onChange={(e) => {
                        const cat = e.target.value as any;
                        setInvoiceCategory(cat);
                        const std = students.find(s => s.id === invoiceStudentId);
                        if (std) {
                          setInvoiceItemName(`${cat} - ${std.name || "Siswa"}`);
                        }
                      }}
                      className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary"
                    >
                      <option value="SPP">SPP Bulanan</option>
                      <option value="Buku">Paket Kitab / Buku</option>
                      <option value="Seragam">Seragam &amp; Atribut</option>
                      <option value="Uang Pangkal">Uang Pangkal / Masuk</option>
                      <option value="Dauroh">Dauroh &amp; Event</option>
                      <option value="Lainnya">Lainnya / Donasi</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                      Nomor Invoice (Opsional)
                    </label>
                    <input
                      type="text"
                      value={invoiceCustomNumber}
                      onChange={(e) => setInvoiceCustomNumber(e.target.value)}
                      placeholder="Otomatis jika kosong"
                      className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    />
                  </div>
                </div>

                {/* 3. Deskripsi / Nama Item */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                    Nama Tagihan / Deskripsi Item *
                  </label>
                  <input
                    type="text"
                    value={invoiceItemName}
                    onChange={(e) => setInvoiceItemName(e.target.value)}
                    placeholder="cth: SPP September 2026 atau Paket Kitab Semester 1"
                    required
                    className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                  />
                </div>

                {/* 4. Nominal Tagihan (Rp) */}
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                    Nominal Tagihan (Rp) *
                  </label>
                  <input
                    type="text"
                    value={invoiceAmount}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^0-9]/g, "");
                      setInvoiceAmount(clean ? Number(clean).toLocaleString("id-ID") : "");
                    }}
                    placeholder="cth: 350.000"
                    required
                    className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-sm font-bold text-m3-onSurface tabular-nums outline-none focus:border-m3-primary"
                  />
                </div>

                {/* 5. Metode Bayar & Status Bayar */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                      Metode Pembayaran
                    </label>
                    <select
                      value={invoicePaymentMethod}
                      onChange={(e) => setInvoicePaymentMethod(e.target.value as any)}
                      className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary"
                    >
                      <option value="transfer">Transfer Bank</option>
                      <option value="cash">Tunai / Cash</option>
                      <option value="qris">QRIS / Online</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                      Status Invoice *
                    </label>
                    <select
                      value={invoiceStatus}
                      onChange={(e) => setInvoiceStatus(e.target.value as any)}
                      className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary"
                    >
                      <option value="Lunas">Lunas (Sudah Dibayar)</option>
                      <option value="Aktif">Belum Lunas (Menunggu)</option>
                    </select>
                  </div>
                </div>

                {/* 6. Tanggal Invoice & Catatan */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                      className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-semibold text-m3-onSurface outline-none focus:border-m3-primary tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-m3-onSurface mb-1">
                      Catatan / Keterangan
                    </label>
                    <input
                      type="text"
                      value={invoiceNotes}
                      onChange={(e) => setInvoiceNotes(e.target.value)}
                      placeholder="cth: Pembayaran via BSI"
                      className="w-full bg-m3-surfaceLow border border-m3-outline rounded-xl px-3 py-2 text-base sm:text-xs font-medium text-m3-onSurface outline-none focus:border-m3-primary"
                    />
                  </div>
                </div>

                {/* Tombol Terbitkan Invoice */}
                <button
                  type="submit"
                  disabled={isSubmittingInvoice}
                  className="w-full py-3 bg-mti-navy hover:bg-mti-navy/90 text-white rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-m3-1 transition cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  {isSubmittingInvoice ? "Menerbitkan Invoice..." : "Terbitkan & Simpan Invoice"}
                </button>
              </form>
            </div>

            {/* SISI KANAN (7 COLS): PRATINJAU INVOICE DIGITAL & AKSI CEPAT */}
            <div className="lg:col-span-7 space-y-4">
              {activePreviewInvoice ? (
                <div className="bg-m3-surface rounded-2xl border border-m3-outline shadow-m3-1 overflow-hidden flex flex-col justify-between">
                  {/* Action Toolbar */}
                  <div className="p-4 bg-m3-surfaceLow border-b border-m3-outline flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-m3-onSurface tabular-nums">
                        Pratinjau Invoice #{activePreviewInvoice.invoiceNumber || activePreviewInvoice.id?.slice(0, 8)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          activePreviewInvoice.status === "Lunas"
                            ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                            : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                        }`}
                      >
                        {activePreviewInvoice.status === "Lunas" ? "LUNAS" : "MENUNGGU"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={downloadingPdf}
                        onClick={() => handleDownloadInvoicePdf(activePreviewInvoice)}
                        className="px-3 py-1.5 bg-m3-primary text-m3-onPrimary hover:opacity-90 disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        title="Unduh Invoice dalam format PDF"
                      >
                        <Download className="w-3.5 h-3.5" /> {downloadingPdf ? "Memproses PDF..." : "Unduh PDF"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(activePreviewInvoice)}
                        className="px-3 py-1.5 bg-mti-navy text-white hover:bg-mti-navy/90 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        title="Cetak langsung menggunakan printer browser"
                      >
                        <Printer className="w-3.5 h-3.5" /> Cetak
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyInvoiceWa(activePreviewInvoice)}
                        className="px-3 py-1.5 bg-m3-secondary text-m3-onSecondary hover:opacity-90 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copas WA
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSendInvoiceWa(activePreviewInvoice)}
                        className="p-1.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline rounded-xl text-xs font-semibold transition hover:opacity-90 cursor-pointer"
                        title="Kirim Langsung ke WhatsApp"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Visual Printable Invoice Container */}
                  <div className="p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900" id="printable-invoice">
                    {/* Invoice Brand Header */}
                    <div className="flex justify-between items-start border-b pb-4 border-slate-200 dark:border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[#07364B] text-white flex items-center justify-center font-black text-sm">
                            S
                          </div>
                          <div>
                            <h2 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight">
                              Ma&apos;had Ta&apos;shil Ilmu &bull; Sahil
                            </h2>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              Layanan Administrasi &amp; Keuangan Terpadu
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-lg font-black text-[#07364B] dark:text-blue-400 uppercase tracking-wider block">
                          INVOICE
                        </span>
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                          #{activePreviewInvoice.invoiceNumber || activePreviewInvoice.id?.slice(0, 8)}
                        </span>
                      </div>
                    </div>

                    {/* Meta info grid */}
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Ditujukan Kepada</span>
                        <h4 className="font-black text-slate-900 dark:text-white text-sm">
                          {activePreviewInvoice.studentName}
                        </h4>
                        <p className="text-slate-600 dark:text-slate-400 font-medium">
                          Kelas: {activePreviewInvoice.className || "Umum"}
                        </p>
                      </div>

                      <div className="space-y-1 text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Informasi Transaksi</span>
                        <p className="text-slate-700 dark:text-slate-300 font-bold">
                          Tanggal: {activePreviewInvoice.date || getWIBDateString()}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          Metode: {activePreviewInvoice.method === "transfer" ? "Transfer Bank" : activePreviewInvoice.method === "cash" ? "Tunai / Kas" : "QRIS"}
                        </p>
                      </div>
                    </div>

                    {/* Table breakdown */}
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="p-3">Pos &amp; Rincian Tagihan</th>
                            <th className="p-3 text-center">Kategori</th>
                            <th className="p-3 text-right">Jumlah</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          <tr>
                            <td className="p-3 font-bold text-slate-900 dark:text-white">
                              {activePreviewInvoice.itemName || activePreviewInvoice.type}
                              {activePreviewInvoice.notes && (
                                <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                                  Catatan: {activePreviewInvoice.notes}
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-center text-slate-600 dark:text-slate-400 font-medium">
                              {activePreviewInvoice.type || "Umum"}
                            </td>
                            <td className="p-3 text-right font-black text-slate-900 dark:text-white">
                              {formatRupiah(activePreviewInvoice.amount || 0)}
                            </td>
                          </tr>
                        </tbody>
                        <tfoot className="bg-slate-50/80 dark:bg-slate-800/80 font-black border-t border-slate-200 dark:border-slate-700">
                          <tr>
                            <td colSpan={2} className="p-3 text-right text-slate-700 dark:text-slate-300">
                              TOTAL DIBAYAR
                            </td>
                            <td className="p-3 text-right text-sm text-[#07364B] dark:text-blue-400 font-black">
                              {formatRupiah(activePreviewInvoice.amount || 0)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* Footer signature & stamp */}
                    <div className="flex justify-between items-end pt-4 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block mb-1">Status Verifikasi</span>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-black text-xs">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>TERVERIFIKASI SAHIL</span>
                        </div>
                      </div>

                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 mb-6">Bendahara / Admin Keuangan</p>
                        <p className="font-bold text-slate-900 dark:text-white border-t border-slate-300 dark:border-slate-700 pt-1">
                          {activePreviewInvoice.createdBy || "Pengelola Sahil"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-m3-surfaceLow rounded-2xl border-2 border-dashed border-m3-outline p-8 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-m3-surface text-m3-onSurfaceVariant border border-m3-outline flex items-center justify-center mx-auto">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-m3-onSurface">
                    Belum Ada Invoice yang Dipilih
                  </h4>
                  <p className="text-xs text-m3-onSurfaceVariant max-w-sm mx-auto">
                    Buat invoice baru di formulir sebelah kiri atau pilih salah satu invoice dari riwayat di bawah untuk melihat pratinjau dan mencetak.
                  </p>
                </div>
              )}
            </div>

          </div>

          {/* RIWAYAT SEMUA INVOICE TERBIT */}
          <div className="bg-m3-surface rounded-2xl p-5 sm:p-6 border border-m3-outline shadow-m3-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-m3-outline">
              <div>
                <h3 className="text-sm font-bold text-m3-onSurface flex items-center gap-2">
                  <Printer className="w-4 h-4 text-m3-primary" /> Riwayat Seluruh Invoice &amp; Kwitansi
                </h3>
                <p className="text-xs text-m3-onSurfaceVariant mt-0.5">
                  Arsip invoice yang telah diterbitkan kepada siswa.
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={invoiceSearchQuery}
                  onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                  placeholder="Cari siswa / no invoice..."
                  className="px-3 py-1.5 text-base sm:text-xs bg-m3-surfaceLow border border-m3-outline rounded-xl outline-none text-m3-onSurface focus:border-m3-primary"
                />

                <select
                  value={invoiceCategoryFilter}
                  onChange={(e) => setInvoiceCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-base sm:text-xs bg-m3-surfaceLow border border-m3-outline rounded-xl font-semibold outline-none text-m3-onSurface cursor-pointer"
                >
                  <option value="ALL">Semua Kategori</option>
                  <option value="SPP">SPP</option>
                  <option value="Buku">Buku / Kitab</option>
                  <option value="Seragam">Seragam</option>
                  <option value="Uang Pangkal">Uang Pangkal</option>
                  <option value="Dauroh">Dauroh</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-m3-surfaceLow text-m3-onSurfaceVariant font-semibold border-b border-m3-outline">
                  <tr>
                    <th className="p-3">No. Invoice</th>
                    <th className="p-3">Nama Siswa</th>
                    <th className="p-3">Kategori &amp; Item</th>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3 text-right">Nominal</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-m3-outline">
                  {allInvoices
                    .filter((inv) => {
                      if (invoiceCategoryFilter !== "ALL" && inv.type !== invoiceCategoryFilter) return false;
                      if (!invoiceSearchQuery) return true;
                      const q = invoiceSearchQuery.toLowerCase();
                      return (
                        inv.studentName?.toLowerCase().includes(q) ||
                        inv.itemName?.toLowerCase().includes(q) ||
                        inv.invoiceNumber?.toLowerCase().includes(q)
                      );
                    })
                    .map((inv) => (
                      <tr key={inv.id} className="hover:bg-m3-surfaceLow transition">
                        <td className="p-3 font-mono font-semibold text-m3-onSurface tabular-nums">
                          #{inv.invoiceNumber || inv.id?.slice(0, 8)}
                        </td>
                        <td className="p-3 font-semibold text-m3-onSurface">
                          {inv.studentName}
                          <span className="block text-[10px] text-m3-onSurfaceVariant font-normal">{inv.className}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-m3-onSurface block">{inv.itemName || inv.type}</span>
                          <span className="text-[10px] text-m3-onSurfaceVariant font-medium">({inv.type || "Umum"})</span>
                        </td>
                        <td className="p-3 text-m3-onSurfaceVariant tabular-nums">
                          {inv.date || getWIBDateString()}
                        </td>
                        <td className="p-3 text-right font-bold text-m3-onSurface tabular-nums">
                          {formatRupiah(inv.amount || 0)}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              inv.status === "Lunas"
                                ? "bg-m3-secondaryContainer text-m3-onSecondaryContainer"
                                : "bg-m3-tertiaryContainer text-m3-onTertiaryContainer"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActivePreviewInvoice(inv);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="p-1.5 bg-m3-surfaceLow hover:bg-m3-outline/20 text-m3-onSurface rounded-lg text-[10px] font-semibold transition cursor-pointer"
                              title="Buka Pratinjau"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyInvoiceWa(inv)}
                              className="p-1.5 bg-m3-secondaryContainer hover:opacity-90 text-m3-onSecondaryContainer rounded-lg text-[10px] font-semibold transition cursor-pointer"
                              title="Copas Format WA"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDownloadInvoicePdf(inv)}
                              className="p-1.5 bg-m3-primaryContainer hover:opacity-90 text-m3-onPrimaryContainer rounded-lg text-[10px] font-semibold transition cursor-pointer"
                              title="Unduh Invoice PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handlePrintInvoice(inv)}
                              className="p-1.5 bg-mti-navy/10 hover:bg-mti-navy/20 text-m3-primary rounded-lg text-[10px] font-semibold transition cursor-pointer"
                              title="Cetak Invoice"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 8. TAB CONTENT 6: ANALYTICS DASHBOARD */}
      {/* ===================================================================== */}
      {activeTab === "dashboard" && (
        <div className="bg-m3-surface rounded-2xl p-6 border border-m3-outline shadow-m3-1">
          <KeuanganDashboard />
        </div>
      )}

      {/* ===================================================================== */}
      {/* 9. TAB CONTENT 7: PENGATURAN & SAKLAR PRIVASI */}
      {/* ===================================================================== */}
      {activeTab === "settings" && (
        <div className="bg-m3-surface rounded-2xl p-6 border border-m3-outline shadow-m3-1 max-w-2xl space-y-6">
          <h2 className="text-lg font-bold text-m3-onSurface flex items-center gap-2">
            <Settings className="w-5 h-5 text-m3-primary" /> Pengaturan Modul Keuangan &amp; Portal Siswa
          </h2>

          <div className="space-y-4 pt-2">
            {/* Saklar 1: Sembunyikan Tagihan Buku ke Siswa */}
            <div className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline flex items-center justify-between gap-4">
              <div>
                <span className="font-semibold text-m3-onSurface block text-sm">Sembunyikan Rincian Tagihan Buku di Portal Siswa</span>
                <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                  Jika aktif, siswa/wali murid hanya melihat buku apa saja yang sudah diterima tanpa melihat angka tagihan belum lunas (mencegah salah paham sebelum verifikasi admin selesai).
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.hideBookBillingFromStudents}
                aria-label="Sembunyikan Rincian Tagihan Buku di Portal Siswa"
                onClick={toggleHideBookBilling}
                className={`w-12 h-6 shrink-0 flex items-center rounded-full p-1 transition cursor-pointer ${
                  settings.hideBookBillingFromStudents ? 'bg-m3-primary justify-end' : 'bg-m3-outline justify-start'
                }`}
              >
                <div className="bg-white w-4 h-4 rounded-full shadow-sm" />
              </button>
            </div>

            {/* Saklar 2: Global Keuangan Enable */}
            <div className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline flex items-center justify-between gap-4">
              <div>
                <span className="font-semibold text-m3-onSurface block text-sm">Aktifkan Menu Keuangan untuk Seluruh Pengguna</span>
                <span className="text-xs text-m3-onSurfaceVariant block mt-0.5">
                  Jika nonaktif, hanya akun admin dan beta tester yang bisa melihat menu keuangan.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.keuanganEnabled}
                aria-label="Aktifkan Menu Keuangan untuk Seluruh Pengguna"
                onClick={toggleFeature}
                className={`w-12 h-6 shrink-0 flex items-center rounded-full p-1 transition cursor-pointer ${
                  settings.keuanganEnabled ? 'bg-m3-secondary justify-end' : 'bg-m3-outline justify-start'
                }`}
              >
                <div className="bg-white w-4 h-4 rounded-full shadow-sm" />
              </button>
            </div>

            {/* Beta Testers Input */}
            <div>
              <label className="block text-xs font-semibold text-m3-onSurface mb-1">Daftar ID Beta Tester (Pisahkan Koma)</label>
              <input
                type="text"
                value={betaTesterInput}
                onChange={(e) => setBetaTesterInput(e.target.value)}
                placeholder="cth: user123, user456"
                className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs outline-none focus:border-m3-primary"
              />
            </div>

            <button
              onClick={saveSettings}
              className="px-5 py-2.5 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs shadow-m3-1 transition cursor-pointer"
            >
              Simpan Pengaturan
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 10. SLIDE-OVER DRAWER DETAIL SISWA */}
      {/* ===================================================================== */}
      {isDrawerOpen && selectedDrawerStudent && (
        <div
          className="fixed inset-0 z-50 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-student-title"
        >
          <div className="absolute inset-0 bg-black/50 transition-opacity" onClick={closeStudentDrawer} />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-xl bg-m3-surface border-l border-m3-outline shadow-m3-3 flex flex-col">
              
              {/* Drawer Header */}
              <div className="p-6 bg-mti-navy text-white flex justify-between items-start">
                <div>
                  <span className="px-2.5 py-0.5 bg-white/15 text-white border border-white/20 rounded-full text-xs font-semibold">
                    Profil Administrasi Siswa
                  </span>
                  <h2 className="text-xl font-bold mt-1 text-white">{selectedDrawerStudent.name}</h2>
                  <p className="text-xs text-white/75 mt-0.5 tabular-nums">
                    {selectedDrawerStudent.className} · NIS: {selectedDrawerStudent.nomorInduk || selectedDrawerStudent.username || "-"}
                  </p>
                </div>
                <button type="button" aria-label="Tutup laci siswa" onClick={closeStudentDrawer} className="p-1 text-white/75 hover:text-white rounded-lg transition-colors cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Summary Badges */}
              <div className="grid grid-cols-3 gap-2 p-4 bg-m3-surfaceLow border-b border-m3-outline text-center tabular-nums">
                <div className="p-2 bg-m3-surface rounded-xl border border-m3-outline">
                  <span className="text-xs font-semibold text-m3-onSurfaceVariant">Total Tagihan</span>
                  <div className="text-xs font-bold text-m3-onSurface mt-0.5">
                    Rp {studentDrawerSummary.totalBill.toLocaleString("id-ID")}
                  </div>
                </div>
                <div className="p-2 bg-m3-surface rounded-xl border border-m3-outline">
                  <span className="text-xs font-semibold text-m3-secondary">Terbayar</span>
                  <div className="text-xs font-bold text-m3-secondary mt-0.5">
                    Rp {studentDrawerSummary.totalPaid.toLocaleString("id-ID")}
                  </div>
                </div>
                <div className="p-2 bg-m3-surface rounded-xl border border-m3-outline">
                  <span className="text-xs font-semibold text-m3-tertiary">Sisa Piutang</span>
                  <div className="text-xs font-bold text-m3-tertiary mt-0.5">
                    Rp {studentDrawerSummary.debt.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              {/* Drawer Sub-tabs */}
              <div className="flex border-b border-m3-outline px-4 pt-2 bg-m3-surface gap-2">
                <button
                  onClick={() => setDrawerActiveSubTab("buku")}
                  className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    drawerActiveSubTab === "buku" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Distribusi Buku
                </button>
                <button
                  onClick={() => setDrawerActiveSubTab("spp")}
                  className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    drawerActiveSubTab === "spp" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Tagihan &amp; SPP
                </button>
                <button
                  onClick={() => setDrawerActiveSubTab("kwitansi")}
                  className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    drawerActiveSubTab === "kwitansi" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVariant hover:text-m3-onSurface"
                  }`}
                >
                  Kwitansi
                </button>
              </div>

              {/* Drawer Body Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {drawerActiveSubTab === "buku" && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-m3-onSurfaceVariant">Status Serah Terima Buku Wajib:</h4>
                    {classCurriculumBooks.map(book => {
                      const inv = studentDrawerInvoices.find(i => i.inventoryId === book.id || i.itemName.includes(book.name));
                      const isReceived = inv?.distributionStatus === "sudah_diterima";
                      const isPaid = inv?.status === "Lunas";

                      return (
                        <div key={book.id} className="p-3 rounded-xl border border-m3-outline bg-m3-surfaceLow flex justify-between items-center gap-3">
                          <div>
                            <div className="font-semibold text-xs text-m3-onSurface">{book.name}</div>
                            <div className="text-xs text-m3-secondary font-mono mt-0.5 tabular-nums">
                              Rp {(book.price || 0).toLocaleString("id-ID")}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {isPaid ? (
                              <span className="px-2.5 py-1 bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-lg text-xs font-semibold">
                                Lunas
                              </span>
                            ) : isReceived ? (
                              <button
                                onClick={() => handleSetStudentBookStatus(selectedDrawerStudent, book, "lunas_cash")}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[10px] font-bold shadow-sm"
                              >
                                Bayar Lunas
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSetStudentBookStatus(selectedDrawerStudent, book, "diberikan_belum_lunas")}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold shadow-sm"
                              >
                                + Berikan
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {drawerActiveSubTab === "spp" && (
                  <div className="space-y-4">
                    {/* Add Custom Invoice Form */}
                    <form onSubmit={handleDrawerCreateCustomInvoice} className="p-4 bg-m3-surfaceLow rounded-xl border border-m3-outline space-y-3">
                      <h4 className="text-xs font-semibold text-m3-onSurface">Tambah Tagihan Manual</h4>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={drawerCustomItemType}
                          onChange={(e: any) => setDrawerCustomItemType(e.target.value)}
                          className="border border-m3-outline p-2 rounded-lg text-base sm:text-xs bg-m3-surface text-m3-onSurface"
                        >
                          <option value="SPP">SPP Bulanan</option>
                          <option value="Seragam">Seragam</option>
                          <option value="Buku">Buku Tambahan</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                        <input
                          type="number"
                          value={drawerCustomItemAmount}
                          onChange={(e) => setDrawerCustomItemAmount(e.target.value)}
                          placeholder="Nominal (Rp)"
                          className="border border-m3-outline p-2 rounded-lg text-base sm:text-xs bg-m3-surface text-m3-onSurface tabular-nums"
                          required
                        />
                      </div>
                      <input
                        type="text"
                        value={drawerCustomItemName}
                        onChange={(e) => setDrawerCustomItemName(e.target.value)}
                        placeholder="Keterangan (cth: SPP Agustus 2026)"
                        className="w-full border border-m3-outline p-2 rounded-lg text-base sm:text-xs bg-m3-surface text-m3-onSurface"
                        required
                      />
                      <button type="submit" className="w-full py-2 bg-m3-primary text-white text-xs font-semibold rounded-lg hover:bg-m3-primary/90 cursor-pointer">
                        Tambah Tagihan
                      </button>
                    </form>

                    {/* Invoices List */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-m3-onSurfaceVariant">Daftar Tagihan Siswa</h4>
                      {studentDrawerInvoices.map(inv => (
                        <div key={inv.id} className="p-3 bg-m3-surfaceLow border border-m3-outline rounded-xl flex justify-between items-center">
                          <div>
                            <div className="font-bold text-xs text-m3-onSurface">{inv.itemName}</div>
                            <div className="text-[11px] text-m3-onSurfaceVariant font-mono">Rp {(inv.amount || 0).toLocaleString("id-ID")}</div>
                          </div>
                          <div>
                            {inv.status === "Lunas" ? (
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                                Lunas ({inv.paymentMethod || "Trf"})
                              </span>
                            ) : (
                              <button
                                onClick={() => handleDrawerPaySingleInvoice(inv.id!, "cash")}
                                className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold"
                              >
                                Terima Bayar
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {drawerActiveSubTab === "kwitansi" && (
                  <div id="printable-receipt" className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4 text-slate-800">
                    <div className="text-center pb-3 border-b border-slate-200">
                      <h3 className="font-black text-sm uppercase tracking-wider">Portal Belajar Sahil</h3>
                      <p className="text-[10px] text-slate-500">Tanda Terima &amp; Rekap Pembayaran Administrasi</p>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="flex justify-between"><span className="text-slate-500">Nama:</span> <span className="font-bold">{selectedDrawerStudent.name}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Kelas:</span> <span>{selectedDrawerStudent.className}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Tanggal Cetak:</span> <span>{new Date().toLocaleDateString("id-ID")}</span></div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Item yang Telah Lunas:</span>
                      {studentDrawerInvoices.filter(i => i.status === "Lunas").map(i => (
                        <div key={i.id} className="flex justify-between text-xs">
                          <span>{i.itemName}</span>
                          <span className="font-mono font-bold">Rp {(i.amount || 0).toLocaleString("id-ID")}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-300 flex justify-between font-black text-sm text-emerald-700">
                      <span>TOTAL LUNAS</span>
                      <span>Rp {studentDrawerSummary.totalPaid.toLocaleString("id-ID")}</span>
                    </div>

                    <button
                      onClick={() => window.print()}
                      className="no-print w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Printer className="w-4 h-4" /> Cetak Kwitansi
                    </button>
                  </div>
                )}

              </div>

            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 11. MODAL TAMBAH / EDIT BUKU (SINKRON KURIKULUM & PRESET) */}
      {/* ===================================================================== */}
      {isBookModalOpen && (
        <div
          className="fixed inset-0 bg-m3-background/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-modal-title"
          onClick={() => setIsBookModalOpen(false)}
        >
          <div
            className="bg-m3-surface rounded-2xl w-full max-w-xl p-6 sm:p-7 shadow-m3-3 border border-m3-outline max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-m3-outline">
              <div>
                <span className="px-2.5 py-0.5 bg-m3-secondaryContainer text-m3-onSecondaryContainer border border-m3-outline rounded-full text-[10px] font-semibold">
                  Sinkronisasi Kurikulum &amp; Inventaris
                </span>
                <h3 id="book-modal-title" className="font-bold text-lg text-m3-onSurface mt-1.5">
                  {bookEditId ? "Edit Judul Kitab / Buku" : "Tambah Judul Kitab / Buku Kurikulum"}
                </h3>
              </div>
              <button
                onClick={() => setIsBookModalOpen(false)}
                aria-label="Tutup modal buku"
                className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4">
              
              {/* Row 1: Jenjang & Alokasi Kelas */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Jenjang Sekolah *</label>
                  <select
                    value={bookFormCategory}
                    onChange={(e) => handleCategoryChangeInBookModal(e.target.value)}
                    className="w-full border border-m3-outline rounded-xl p-2.5 text-base sm:text-xs font-semibold bg-m3-surfaceLow text-m3-onSurface focus:border-m3-primary outline-none"
                  >
                    {["SMA", "MTI", "Marwah"].map(c => <option key={c} value={c}>{c}</option>)}
                    {!["SMA", "MTI", "Marwah"].includes(bookFormCategory) && (
                      <option value={bookFormCategory}>{bookFormCategory}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Alokasi Kelas / Angkatan *</label>
                  <select
                    value={bookFormClass}
                    onChange={(e) => setBookFormClass(e.target.value)}
                    className="w-full border border-m3-outline rounded-xl p-2.5 text-base sm:text-xs font-semibold bg-m3-surfaceLow text-m3-onSurface focus:border-m3-primary outline-none"
                  >
                    {getClassesForCategory(bookFormCategory).map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                    {bookFormClass && !getClassesForCategory(bookFormCategory).includes(bookFormClass) && (
                      <option value={bookFormClass}>{bookFormClass}</option>
                    )}
                  </select>
                </div>
              </div>

              {/* Quick Preset Chips for Selected Jenjang */}
              <div className="p-3.5 bg-m3-surfaceLow rounded-xl border border-m3-outline">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold text-m3-onSurface flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-m3-primary" /> Pilih Cepat Kitab ({bookFormCategory}):
                  </span>
                  <span className="text-[10px] text-m3-onSurfaceVariant">Klik untuk auto-fill</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                  {getSubjectsForCategory(bookFormCategory).map((preset) => {
                    const isSelected = bookFormSubject === preset.subject && bookFormName === preset.defaultBookTitle;
                    return (
                      <button
                        key={preset.subject}
                        type="button"
                        onClick={() => handleApplyPresetChip(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer ${
                          isSelected
                            ? "bg-mti-navy text-white shadow-m3-1"
                            : "bg-m3-surface text-m3-onSurface border border-m3-outline hover:border-m3-secondary hover:text-m3-secondary"
                        }`}
                      >
                        <span>{preset.subject}:</span>
                        <span className="font-normal truncate max-w-[120px]">{preset.defaultBookTitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 2: Mata Pelajaran (Dropdown Tersinkron) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-m3-onSurface">Mata Pelajaran (Tersinkron) *</label>
                  {isCustomSubject ? (
                    <button
                      type="button"
                      onClick={() => {
                        const avail = getSubjectsForCategory(bookFormCategory);
                        if (avail.length > 0) handleSelectSubjectPreset(avail[0].subject);
                      }}
                      className="text-[11px] text-m3-primary hover:underline font-semibold cursor-pointer"
                    >
                      Pilih dari Daftar Mapel Baku
                    </button>
                  ) : null}
                </div>

                {!isCustomSubject ? (
                  <select
                    value={bookFormSubject}
                    onChange={(e) => handleSelectSubjectPreset(e.target.value)}
                    className="w-full border border-m3-outline rounded-xl p-2.5 text-base sm:text-xs font-semibold bg-m3-surfaceLow text-m3-onSurface focus:border-m3-primary outline-none"
                  >
                    <optgroup label={`Daftar Mapel Resmi (${bookFormCategory})`}>
                      {getSubjectsForCategory(bookFormCategory).map(item => (
                        <option key={item.subject} value={item.subject}>
                          {item.subject} - {item.defaultBookTitle}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Kustom">
                      <option value="CUSTOM">+ Tulis Mata Pelajaran Manual...</option>
                    </optgroup>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={bookFormSubject}
                    onChange={(e) => setBookFormSubject(e.target.value)}
                    placeholder="Ketik nama mata pelajaran baru..."
                    className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs font-medium focus:border-m3-primary outline-none"
                    required
                  />
                )}
              </div>

              {/* Row 3: Judul Kitab / Buku (Auto-Prefilled) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-m3-onSurface">Judul Kitab / Buku Fisik *</label>
                  <span className="text-[10px] text-m3-onSecondaryContainer font-semibold bg-m3-secondaryContainer px-2 py-0.5 rounded">
                    Tersinkron Otomatis
                  </span>
                </div>
                <input
                  type="text"
                  value={bookFormName}
                  onChange={(e) => setBookFormName(e.target.value)}
                  placeholder="Contoh: Syarah Al-Ushul Al-Tsalatsah"
                  className="w-full border border-m3-outline rounded-xl p-2.5 text-base sm:text-xs font-semibold text-m3-onSurface bg-m3-surfaceLow focus:border-m3-secondary outline-none"
                  required
                />
                <p className="text-[10px] text-m3-onSurfaceVariant mt-1">
                  *Judul buku terisi otomatis dari mapel yang dipilih, namun Anda tetap dapat menambahkan info jilid/cetakan jika diperlukan.
                </p>
              </div>

              {/* Row 4: Harga & Stok */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Harga Tagih Siswa (Rp) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-semibold text-m3-onSurfaceVariant">Rp</span>
                    <input
                      type="number"
                      value={bookFormPrice}
                      onChange={(e) => setBookFormPrice(e.target.value)}
                      placeholder="65000"
                      className="w-full border border-m3-outline bg-m3-surfaceLow rounded-xl pl-9 pr-3 py-2.5 text-base sm:text-xs font-mono font-semibold text-m3-onSurface focus:border-m3-primary outline-none tabular-nums"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Stok Fisik di Gudang</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={bookFormQuantity}
                      onChange={(e) => setBookFormQuantity(e.target.value)}
                      placeholder="0"
                      className="w-full border border-m3-outline bg-m3-surfaceLow rounded-xl pr-9 pl-3 py-2.5 text-base sm:text-xs font-mono font-semibold text-m3-onSurface focus:border-m3-primary outline-none tabular-nums"
                    />
                    <span className="absolute right-3 top-2.5 text-xs font-semibold text-m3-onSurfaceVariant">pcs</span>
                  </div>
                </div>
              </div>

              {/* Row 5: Penerbit / Cetakan */}
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">Penerbit / Catatan Cetakan (Opsional)</label>
                <input
                  type="text"
                  value={bookFormPublisher}
                  onChange={(e) => setBookFormPublisher(e.target.value)}
                  placeholder="Contoh: Darul Haq / Maktabah Sahil / Jilid 1"
                  className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs focus:border-m3-primary outline-none"
                />
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-2 pt-4 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
                  className="px-4 py-2.5 bg-m3-surfaceLow hover:bg-m3-outline/20 text-m3-onSurface border border-m3-outline font-semibold rounded-xl text-xs transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-m3-secondary hover:bg-m3-secondary/90 text-m3-onSecondary font-semibold rounded-xl text-xs shadow-m3-1 transition flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> {bookEditId ? "Simpan Perubahan" : "Tambahkan ke Kurikulum"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 12. MODAL TAMBAH / EDIT SARPRAS */}
      {/* ===================================================================== */}
      {isSarprasModalOpen && (
        <div
          className="fixed inset-0 bg-m3-background/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sarpras-modal-title"
          onClick={() => setIsSarprasModalOpen(false)}
        >
          <div
            className="bg-m3-surface rounded-2xl w-full max-w-md p-6 shadow-m3-3 border border-m3-outline"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-m3-outline">
              <h3 id="sarpras-modal-title" className="font-bold text-lg text-m3-onSurface">
                {sarprasEditId ? "Edit Aset Sarpras" : "Tambah Aset Sarpras Baru"}
              </h3>
              <button
                onClick={() => setIsSarprasModalOpen(false)}
                aria-label="Tutup modal sarpras"
                className="p-1.5 text-m3-onSurfaceVariant hover:text-m3-onSurface rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSarpras} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">Nama Barang / Aset *</label>
                <input
                  type="text"
                  value={sarprasFormName}
                  onChange={(e) => setSarprasFormName(e.target.value)}
                  placeholder="Contoh: Proyektor Epson EB-X500"
                  className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs font-medium outline-none focus:border-m3-primary"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Kode Inventaris</label>
                  <input
                    type="text"
                    value={sarprasFormCode}
                    onChange={(e) => setSarprasFormCode(e.target.value)}
                    placeholder="AST-1001"
                    className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs font-medium outline-none focus:border-m3-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Jumlah Unit</label>
                  <input
                    type="number"
                    value={sarprasFormQty}
                    onChange={(e) => setSarprasFormQty(e.target.value)}
                    className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs font-medium tabular-nums outline-none focus:border-m3-primary"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Lokasi / Ruangan</label>
                  <input
                    type="text"
                    value={sarprasFormLocation}
                    onChange={(e) => setSarprasFormLocation(e.target.value)}
                    placeholder="Kantor / Ruang Ustadz"
                    className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs font-medium outline-none focus:border-m3-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-m3-onSurface mb-1">Kondisi</label>
                  <select
                    value={sarprasFormCondition}
                    onChange={(e) => setSarprasFormCondition(e.target.value)}
                    className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs font-semibold outline-none focus:border-m3-primary"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                    <option value="Rusak">Rusak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-m3-onSurface mb-1">Catatan Tambahan</label>
                <textarea
                  value={sarprasFormNotes}
                  onChange={(e) => setSarprasFormNotes(e.target.value)}
                  placeholder="Keterangan garansi, no seri, dsb..."
                  className="w-full border border-m3-outline bg-m3-surfaceLow text-m3-onSurface rounded-xl p-2.5 text-base sm:text-xs h-20 outline-none focus:border-m3-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-m3-outline">
                <button
                  type="button"
                  onClick={() => setIsSarprasModalOpen(false)}
                  className="px-4 py-2 bg-m3-surfaceLow text-m3-onSurface border border-m3-outline font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-mti-navy hover:bg-mti-navy/90 text-white font-semibold rounded-xl text-xs shadow-m3-1 cursor-pointer"
                >
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
