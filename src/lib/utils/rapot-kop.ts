import { RapotKopSettings, RapotKopUnitConfig, RapotKopUnitKey } from "@/types";
import { DEFAULT_MTI_DIRECTOR_NAME, DEFAULT_MTI_DIRECTOR_TITLE } from "@/lib/utils/rapot";

export const RAPOT_KOP_UNITS: { key: RapotKopUnitKey; label: string; shortLabel: string }[] = [
  { key: "sd", label: "SD Islam Sahabat Ilmu", shortLabel: "SD" },
  { key: "tk", label: "TK / PAUD Islam Sahabat Ilmu", shortLabel: "TK / PAUD" },
  { key: "sma", label: "SMA Islam Sahabat Ilmu", shortLabel: "SMA" },
  { key: "mti", label: "Ma'had Ta'shil Ilmu (MTI)", shortLabel: "MTI" },
];

export const DEFAULT_RAPOT_KOP_SETTINGS: RapotKopSettings = {
  sd: {
    foundationName: "YAYASAN ISLAM SAHABAT SUNNAH",
    schoolName: "SAHABAT ILMU ISLAMIC SCHOOL",
    subtitle: "",
    address: "Jl. Sahabat Sunnah No. 07, Semarang",
    contactLine: "Telp: (024) 87654321 • Email: sd@sahabatilmu.sch.id",
    documentTitle: "LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPOR)",
    city: "Semarang",
    principalTitle: "Kepala Sekolah SD Sahil",
    principalName: "Nisa Taqina, S.Gz., S.Pd., M.M.",
    signatureDate: "",
  },
  tk: {
    foundationName: "YAYASAN ISLAM SAHABAT SUNNAH",
    schoolName: "TAMAN KANAK-KANAK ISLAM SAHABAT ILMU",
    subtitle: "Pendidikan Anak Usia Dini Berkarakter Shalih, Mandiri, dan Beraqidah Shahihah",
    address: "Jl. Sahabat Sunnah No. 07, Semarang",
    contactLine: "Telp: (024) 87654321 • Email: tk@sahabatilmu.sch.id",
    documentTitle: "LAPORAN CAPAIAN PERKEMBANGAN ANAK DIDIK",
    city: "Semarang",
    principalTitle: "Kepala TK Islam Sahabat Ilmu",
    principalName: "",
    signatureDate: "",
  },
  sma: {
    foundationName: "YAYASAN ISLAM SAHABAT SUNNAH",
    schoolName: "SEKOLAH MENENGAH ATAS ISLAM SAHABAT ILMU",
    subtitle: "SK MENTERI NO.AHU-003493.AH.01.04 TAHUN 2019",
    address: "Jl. Tlogosari Raya II No. 52, Muktiharjo Kidul, Pedurungan, Semarang",
    contactLine: "Semarang – Jawa Tengah",
    documentTitle: "LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPOR)",
    city: "Semarang",
    principalTitle: "Kepala SMA / Mudir Ma'had",
    principalName: "",
    signatureDate: "",
  },
  mti: {
    foundationName: "YAYASAN ISLAM SAHABAT SUNNAH",
    schoolName: "MA'HAD TA'SHIL ILMU SAHABAT ILMU",
    subtitle: "SK MENTERI NO.AHU-003493.AH.01.04 TAHUN 2019",
    address: "Jl. Tlogosari Raya II No. 52, Muktiharjo Kidul, Pedurungan, Semarang",
    contactLine: "Semarang – Jawa Tengah",
    documentTitle: "LAPORAN HASIL BELAJAR SANTRI (RAPOR)",
    city: "Semarang",
    principalTitle: DEFAULT_MTI_DIRECTOR_TITLE,
    principalName: DEFAULT_MTI_DIRECTOR_NAME,
    signatureDate: "",
  },
};

/**
 * Normalizes a partial or legacy Firestore kop object into a complete RapotKopSettings.
 */
export function normalizeRapotKopSettings(
  raw?: Partial<Record<RapotKopUnitKey, Partial<RapotKopUnitConfig>>> | null
): RapotKopSettings {
  const rawMti = raw?.mti || {};
  const mtiMerged: RapotKopUnitConfig = {
    ...DEFAULT_RAPOT_KOP_SETTINGS.mti,
    ...rawMti,
    principalTitle: rawMti.principalTitle?.trim() || DEFAULT_RAPOT_KOP_SETTINGS.mti.principalTitle,
    principalName: rawMti.principalName?.trim() || DEFAULT_RAPOT_KOP_SETTINGS.mti.principalName,
  };
  return {
    sd: { ...DEFAULT_RAPOT_KOP_SETTINGS.sd, ...(raw?.sd || {}) },
    tk: { ...DEFAULT_RAPOT_KOP_SETTINGS.tk, ...(raw?.tk || {}) },
    sma: { ...DEFAULT_RAPOT_KOP_SETTINGS.sma, ...(raw?.sma || {}) },
    mti: mtiMerged,
  };
}

/**
 * Resolves the appropriate Kop configuration for a jenjang / class category.
 */
export function resolveRapotKopUnit(
  settings: RapotKopSettings | null | undefined,
  unitOrCategory: string
): RapotKopUnitConfig {
  const normalized = normalizeRapotKopSettings(settings);
  const val = (unitOrCategory || "").trim().toUpperCase();
  if (val === "TK" || val === "PAUD" || val.includes("TK")) return normalized.tk;
  if (val === "SD" || val.includes("SD")) return normalized.sd;
  if (val === "SMA" || val.includes("SMA")) return normalized.sma;
  return normalized.mti;
}
