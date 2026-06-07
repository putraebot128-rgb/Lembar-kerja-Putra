/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Entity {
  id: string;
  name: string;
  type: "PT" | "OP";
  npwp: string;
  keterangan: string;
  createdAt: number; // TS timestamp
}

export type CategoryKey =
  | "PPH_21"
  | "PPH_23_26"
  | "PPH_BADAN"
  | "PPH_UMKM"
  | "PPN"
  | "CEK_INVOICE"
  | "LAP_KEUANGAN"
  | "REKONSILIASI"
  | "AUDIT_SUPPORT"
  | "LAINNYA";

export interface TaskChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface TaskWorksheet {
  checklist: TaskChecklistItem[];
  formData: Record<string, string>;
  catatan: string;
  catatanUpdatedAt?: number;
}

export type TaskStatus = "belum" | "proses" | "selesai" | "terlambat";
export type TaskPriority = "tinggi" | "sedang" | "rendah";
export type PeriodType = "harian" | "mingguan" | "bulanan" | "tahunan" | "adhoc";

export interface Task {
  id: string;
  entityId: string;
  title: string;
  category: CategoryKey;
  periodType: PeriodType;
  periodeLabel: string; // e.g. "Januari 2026", "Q1 2026"
  deadlineDJP: string | null; // "YYYY-MM-DD"
  deadlineInternal: string | null; // "YYYY-MM-DD"
  status: TaskStatus;
  isRecurring: boolean;
  recurringTemplate: boolean; // true = ini adalah template recurring
  prioritas: TaskPriority;
  notes: string;
  worksheet: TaskWorksheet;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

export const CATEGORIES: Record<CategoryKey, { label: string; color: string }> = {
  PPH_21: { label: "PPh 21 (Karyawan)", color: "bg-blue-100 text-blue-800 border-blue-200" },
  PPH_23_26: { label: "PPh 23/26", color: "bg-purple-100 text-purple-800 border-purple-200" },
  PPH_BADAN: { label: "PPh Badan / SPT Tahunan", color: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  PPH_UMKM: { label: "PPh UMKM OP", color: "bg-teal-100 text-teal-800 border-teal-200" },
  PPN: { label: "PPN & Faktur Pajak", color: "bg-orange-100 text-orange-800 border-orange-200" },
  CEK_INVOICE: { label: "Cek Invoice", color: "bg-amber-100 text-amber-800 border-amber-200" },
  LAP_KEUANGAN: { label: "Laporan Keuangan", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  REKONSILIASI: { label: "Rekonsiliasi", color: "bg-slate-100 text-slate-800 border-slate-200" },
  AUDIT_SUPPORT: { label: "Audit Support", color: "bg-rose-100 text-rose-800 border-rose-200" },
  LAINNYA: { label: "Lainnya", color: "bg-gray-100 text-gray-800 border-gray-200" },
};

// Default DJP deadline days (relative to current or target month)
export const DEADLINE_DJP = {
  PPH_21_SETOR: 10,        // Day 10 of monthly period
  PPH_21_LAPOR: 20,        // Day 20 of monthly period
  PPH_23_SETOR: 10,        // Day 10 of monthly period
  PPH_23_LAPOR: 20,        // Day 20 of monthly period
  PPN_LAPOR: 30,           // Last day of following month
  PPH_UMKM_SETOR: 15,      // Day 15 of monthly period
  SPT_TAHUNAN_BADAN: {     // April 30 of following year
    month: 4,
    day: 30
  },
  SPT_TAHUNAN_OP: {        // March 31 of following year
    month: 3,
    day: 31
  }
};

// Standard Checklists based on categories
export const CHECKLIST_TEMPLATES: Record<CategoryKey, string[]> = {
  PPH_21: [
    "Kumpulkan data gaji karyawan",
    "Hitung PPh 21 terutang",
    "Buat bukti potong",
    "Setor ke bank (SSP/NTPN)",
    "Lapor e-SPT PPh 21",
    "Simpan bukti lapor",
  ],
  PPN: [
    "Cek seluruh invoice masuk",
    "Validasi invoice sebelum faktur",
    "Buat Faktur Pajak Keluaran di e-Faktur",
    "Upload e-Faktur",
    "Hitung PPN Lebih/Kurang Bayar",
    "Setor PPN (jika KB)",
    "Lapor SPT Masa PPN",
    "Simpan bukti lapor",
  ],
  PPH_23_26: [
    "Identifikasi transaksi objek PPh 23/26",
    "Hitung PPh 23/26 terutang",
    "Buat bukti potong",
    "Setor ke bank",
    "Lapor e-SPT PPh 23/26",
    "Simpan bukti lapor",
  ],
  PPH_BADAN: [
    "Siapkan laporan keuangan audited/unaudited",
    "Rekonsiliasi fiskal",
    "Hitung PPh Badan terutang",
    "Kurangi kredit pajak (angsuran PPh 25)",
    "Tentukan KB/LB/Nihil",
    "Buat SPT Tahunan Badan",
    "Lapor e-Filing / DJP Online",
    "Simpan bukti lapor",
  ],
  PPH_UMKM: [
    "Kumpulkan data omset bulan ini",
    "Hitung PPh (0.5% x omset)",
    "Buat kode billing",
    "Setor ke bank",
    "Simpan bukti setor (NTPN)",
  ],
  CEK_INVOICE: [
    "Terima invoice dari vendor/klien",
    "Cek kelengkapan data invoice",
    "Verifikasi nominal dan PPN",
    "Tentukan apakah kena PPh 23",
    "Paraf dan setujui untuk faktur",
    "Arsip invoice",
  ],
  LAP_KEUANGAN: [
    "Tutup buku bulan ini",
    "Buat jurnal penyesuaian",
    "Susun Neraca",
    "Susun Laporan Laba Rugi",
    "Susun Laporan Arus Kas",
    "Review dan finalisasi",
    "Kirim ke atasan/pihak terkait",
  ],
  REKONSILIASI: [
    "Download mutasi rekening bank",
    "Cocokkan dengan buku kas/bank",
    "Identifikasi selisih",
    "Buat jurnal koreksi",
    "Rekonsiliasi pajak (PPh vs buku)",
    "Dokumentasikan hasil rekonsiliasi",
  ],
  AUDIT_SUPPORT: [
    "Kumpulkan data transaksi yang diperiksa",
    "Siapkan buku besar & voucher pendukung",
    "Buat kertas kerja rekonsiliasi",
    "Review dokumentasi invoice dan pajak",
    "Siapkan tanggapan tertulis untuk pemeriksa",
    "Simpan riwayat korespondensi pemeriksaan",
  ],
  LAINNYA: [
    "Identifikasi instruksi khusus tugas",
    "Kumpulkan dokumen pendukung",
    "Lakukan analisis / pemrosesan",
    "Dapatkan persetujuan atasan jika perlu",
    "Dokumentasikan hasil penyelesaian",
  ],
};
