/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

export type KasusStatus =
  | "invoice_diterima"
  | "dokumen_dikumpulkan"
  | "waive_diajukan"
  | "menunggu_jawaban_pelayaran"
  | "jawaban_diterima"
  | "refund_diajukan"
  | "menunggu_invoice_depo"
  | "invoice_depo_diterima"
  | "siap_diteruskan_penagihan"
  | "selesai";

export type KontainerStatus =
  | "menunggu_keputusan"
  | "ditolak_tagih_full"
  | "disetujui_penuh_proses_refund"
  | "disetujui_sebagian_refund_dan_tagih"
  | "refund_selesai"
  | "diteruskan_penagihan"
  | "selesai";

export interface MasterCustomer {
  id: string;
  nama: string;
  alamat: string;
  kontakPIC: string;
  teleponPIC: string;
  npwp: string;
  emailResmi: string;
  catatanKhusus: string;
  createdAt: number;
  updatedAt: number;
}

export interface PersyaratanDoc {
  id: string;
  namaDokumen: string;
  wajib: boolean;
}

export interface PersyaratanDocInstance extends PersyaratanDoc {
  sudahAda: boolean;
}

export interface MasterPelayaran {
  id: string;
  nama: string;
  kontakPIC: string;
  emailPengajuanWaive: string;
  batasWaktuPengajuan: number; // in Days
  metodePengajuan: "online" | "offline" | "keduanya";
  portalOnline?: string;
  persyaratanDokumen: PersyaratanDoc[];
  ketentuanKhusus: string;
  catatan: string;
  createdAt: number;
  updatedAt: number;
}

export interface MasterDepo {
  id: string;
  nama: string;
  lokasi: string;
  alamat: string;
  kontakPIC: string;
  telepon: string;
  email: string;
  persyaratanRefund: PersyaratanDoc[];
  ketentuanKhusus: string;
  catatan: string;
  createdAt: number;
  updatedAt: number;
}

export interface BiayaKontainer {
  biayaRepair: number;
  admRepair: number;
  ppnRepair: number;
  totalInvoice: number;
}

export interface KontainerCaseItem {
  id: string;
  nomorKontainer: string; // ISO 6346: ABCD1234567
  nomorInvoice: string;
  tanggalInvoice: string; // YYYY-MM-DD
  biayaRepair: number;
  admRepair: number;
  ppnRepair: number;
  totalInvoice: number; // biaya + adm + ppn
  keputusanWaive: "menunggu" | "ditolak" | "disetujui_penuh" | "disetujui_sebagian" | null;
  nominalDisetujuiWaive: number | null;
  catatanKeputusan: string;
  nominalRefundAktualDepo: number | null;
  nominalTagihanCustomer: number | null;
  statusKontainer: KontainerStatus;
}

export interface RepairDocument {
  name: string;
  url: string;
  uploadedAt: number;
  stage: string; // "Invoice Repair" | "Dokumen Waive" | "Balasan Pelayaran" | "Dokumen Refund" | "Invoice Depo" | "Lainnya"
}

export interface ActivityLog {
  id: string;
  timestamp: number;
  fromStatus: KasusStatus | null;
  toStatus: KasusStatus;
  userId: string;
  userName: string;
  note: string;
}

export interface RepairCase {
  id: string;
  userId: string;

  // === DATA HEADER KASUS ===
  nomorAju: string;
  nomorBL: string;
  customerId: string; // Ref to repair_master_customer
  pelayaranId: string; // Ref to repair_master_pelayaran
  depoId: string; // Ref to repair_master_depo

  // === STATUS KASUS ===
  statusKasus: KasusStatus;

  // === DATA KONTAINER ===
  kontainers: KontainerCaseItem[];

  // === PENGAJUAN WAIVE ===
  tanggalPengajuanWaive: string | null;
  metodePengajuanWaive: "online" | "offline" | null;
  checklistDokumenWaive: PersyaratanDocInstance[];

  // === JAWABAN PELAYARAN ===
  tanggalJawabanPelayaran: string | null;
  catatanJawabanPelayaran: string;

  // === PENGAJUAN REFUND KE DEPO ===
  tanggalPengajuanRefund: string | null;
  metodePengajuanRefund: "online" | "offline" | null;
  checklistDokumenRefund: PersyaratanDocInstance[];

  // === INVOICE FINAL DEPO ===
  nomorInvoiceDepo: string;
  tanggalInvoiceDepo: string | null;

  // === PENAGIHAN ===
  statusPenagihan: "belum" | "siap_diteruskan" | "sudah_diteruskan" | null;
  tanggalDiteruskankePenagihan: string | null;
  catatanPenagihan: string;

  // === DOCUMENTS & HISTORY ===
  documents: RepairDocument[];
  activityLogs: ActivityLog[];

  // === METADATA ===
  catatan: string;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

export type RepairTemplateType =
  | "email_waive"
  | "email_refund"
  | "suratkuasa_waive"
  | "suratkuasa_refund";

export interface RepairTemplate {
  id: string;
  type: RepairTemplateType;
  nama: string;
  konten: string;
  updatedAt: number;
}
