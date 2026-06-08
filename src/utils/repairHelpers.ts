/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import { RepairCase, KasusStatus } from "../types/repair";

// Format currency to Indonesian Rupiah (Rp X.XXX.XXX)
export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined) return "Rp 0";
  const formatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return formatter.format(value).replace(/\s+/g, " ");
}

const INDONESIAN_MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

// Format date string YYYY-MM-DD or standard ISO strings/Date to Indonesia format: DD MMMM YYYY
export function formatLocalDate(dateValue: string | number | Date | null | undefined): string {
  if (!dateValue) return "-";
  
  try {
    let dateObj: Date;
    
    if (dateValue instanceof Date) {
      dateObj = dateValue;
    } else if (typeof dateValue === "number") {
      dateObj = new Date(dateValue);
    } else {
      // It is a string like YYYY-MM-DD or ISO
      // Try to parse YYYY-MM-DD safely without timezones shifting
      const parts = dateValue.split("-");
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        dateObj = new Date(year, month, day);
      } else {
        dateObj = new Date(dateValue);
      }
    }
  } catch (err) {
    return "-";
  }

  // Double check inside try context
  const dateObj = typeof dateValue === "number" ? new Date(dateValue) : new Date(String(dateValue));
  if (isNaN(dateObj.getTime())) return "-";
  
  const day = dateObj.getDate();
  const monthIndex = dateObj.getMonth();
  const year = dateObj.getFullYear();
  
  return `${day} ${INDONESIAN_MONTHS[monthIndex]} ${year}`;
}

// Format UNIX Epoch millisecond to Indonesian stamp
export function formatUnixTimestamp(timestamp: number | null | undefined): string {
  if (!timestamp) return "-";
  const dateObj = new Date(timestamp);
  const formattedDate = formatLocalDate(dateObj);
  const hours = String(dateObj.getHours()).padStart(2, "0");
  const minutes = String(dateObj.getMinutes()).padStart(2, "0");
  return `${formattedDate} pukul ${hours}:${minutes}`;
}

// Validator for Container Number (4 capital letters + 7 numbers, e.g. TCKU1234567)
export function validateContainerNumber(num: string): boolean {
  const cleaned = num.replace(/\s+/g, "").toUpperCase();
  return /^[A-Z]{4}\d{7}$/.test(cleaned);
}

// Financial calculations
export function hitungTagihanCustomer(kasus: RepairCase): number {
  if (!kasus.kontainers) return 0;
  return kasus.kontainers.reduce((acc, curr) => acc + (curr.nominalTagihanCustomer || 0), 0);
}

interface UserSignatureProfile {
  namaPenandatangan?: string;
  jabatanPenandatangan?: string;
}

export function replacePlaceholders(
  templateText: string,
  kasus: RepairCase,
  profilUser: UserSignatureProfile
): string {
  const listKontainers = kasus.kontainers.map((k) => k.nomorKontainer).join(", ") || "-";
  const totalBiayaEir = kasus.kontainers.reduce((acc, curr) => acc + (curr.totalInvoice || 0), 0);
  const totalWaive = kasus.kontainers.reduce((acc, curr) => acc + (curr.nominalDisetujuiWaive || 0), 0);
  const totalRefund = kasus.kontainers.reduce((acc, curr) => acc + (curr.nominalRefundAktualDepo || 0), 0);

  const placeholders: Record<string, string> = {
    "{{NOMOR_KONTAINER}}": listKontainers,
    "{{NAMA_CUSTOMER}}": "Customer Umum",
    "{{PELAYARAN}}": "Pelayaran Mitra",
    "{{NOMOR_BL}}": kasus.nomorBL || "-",
    "{{NOMOR_AJU}}": kasus.nomorAju || "-",
    "{{NOMINAL_INVOICE}}": formatRupiah(totalBiayaEir),
    "{{NOMINAL_WAIVE_DIAJUKAN}}": formatRupiah(totalBiayaEir),
    "{{NOMINAL_DISETUJUI}}": formatRupiah(totalWaive),
    "{{NOMINAL_REFUND}}": formatRupiah(totalRefund),
    "{{NOMINAL_TAGIHAN_CUSTOMER}}": formatRupiah(hitungTagihanCustomer(kasus)),
    "{{TANGGAL_HARI_INI}}": formatLocalDate(new Date()),
    "{{NAMA_PENANDATANGAN}}": profilUser.namaPenandatangan || "(Nama Penandatangan belum diset)",
    "{{JABATAN_PENANDATANGAN}}": profilUser.jabatanPenandatangan || "(Jabatan Penandatangan belum diset)",
  };

  let processed = templateText;
  Object.entries(placeholders).forEach(([key, value]) => {
    processed = processed.split(key).join(value);
  });

  return processed;
}

// Generate default profile settings for signing documents
export function getSavedSignatureProfile(): UserSignatureProfile {
  try {
    const data = localStorage.getItem("taxdesk_signature_profile");
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Signature profile parse error", e);
  }
  return {
    namaPenandatangan: "Putra Ebot",
    jabatanPenandatangan: "Koordinator Logistik & Pajak",
  };
}

export function saveSignatureProfile(profile: UserSignatureProfile): void {
  localStorage.setItem("taxdesk_signature_profile", JSON.stringify(profile));
}

export const backwardStatusMap: Record<KasusStatus, KasusStatus | null> = {
  invoice_diterima: null,
  dokumen_dikumpulkan: "invoice_diterima",
  waive_diajukan: "dokumen_dikumpulkan",
  menunggu_jawaban_pelayaran: "waive_diajukan",
  jawaban_diterima: "menunggu_jawaban_pelayaran",
  refund_diajukan: "jawaban_diterima",
  menunggu_invoice_depo: "refund_diajukan",
  invoice_depo_diterima: "menunggu_invoice_depo",
  siap_diteruskan_penagihan: "invoice_depo_diterima",
  selesai: null,
};

export const forwardStatusLabels: Record<KasusStatus, string> = {
  invoice_diterima: "Kumpulkan Dokumen",
  dokumen_dikumpulkan: "Ajukan Waive",
  waive_diajukan: "Kirim File ke CS",
  menunggu_jawaban_pelayaran: "Kemas Jawaban CS",
  jawaban_diterima: "Ajukan Refund",
  refund_diajukan: "Selesaikan Invoice Depo",
  menunggu_invoice_depo: "Terima Invoice Depo",
  invoice_depo_diterima: "Diteruskan ke Penagihan",
  siap_diteruskan_penagihan: "Tutup Kasus",
  selesai: "Selesai",
};

export function substituteTemplateVariables(
  templateText: string,
  kasus: RepairCase,
  profilUser: { nama: string; jabatan: string }
): string {
  return replacePlaceholders(templateText, kasus, {
    namaPenandatangan: profilUser.nama,
    jabatanPenandatangan: profilUser.jabatan,
  });
}
