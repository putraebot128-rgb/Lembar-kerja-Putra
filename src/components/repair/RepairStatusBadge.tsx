/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React from "react";
import { KasusStatus } from "../../types/repair";

interface RepairStatusBadgeProps {
  status: KasusStatus;
}

export const STATUS_LABELS: Record<KasusStatus, string> = {
  invoice_diterima: "Invoice Diterima",
  dokumen_dikumpulkan: "Dokumen Dikumpulkan",
  waive_diajukan: "Waive Diajukan",
  menunggu_jawaban_pelayaran: "Menunggu CS Pelayaran",
  jawaban_diterima: "Jawaban Diterima",
  refund_diajukan: "Refund Diajukan ke Depo",
  menunggu_invoice_depo: "Menunggu Invoice Depo",
  invoice_depo_diterima: "Invoice Depo Diterima",
  siap_diteruskan_penagihan: "Siap Penagihan Customer",
  selesai: "Selesai",
};

export const STATUS_COLORS: Record<KasusStatus, { bg: string; text: string; border: string }> = {
  invoice_diterima: {
    bg: "bg-slate-50 text-slate-700 border-slate-200 shadow-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  },
  dokumen_dikumpulkan: {
    bg: "bg-blue-50 text-blue-700 border-blue-200 shadow-blue-100",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  waive_diajukan: {
    bg: "bg-sky-50 text-sky-700 border-sky-200 shadow-sky-100",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  menunggu_jawaban_pelayaran: {
    bg: "bg-amber-50 text-amber-700 border-amber-200 shadow-amber-100",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  jawaban_diterima: {
    bg: "bg-teal-50 text-teal-700 border-teal-200 shadow-teal-105",
    text: "text-teal-700",
    border: "border-teal-200",
  },
  refund_diajukan: {
    bg: "bg-purple-50 text-purple-700 border-purple-200 shadow-purple-100",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  menunggu_invoice_depo: {
    bg: "bg-violet-50 text-violet-750 border-violet-200 shadow-violet-100",
    text: "text-violet-750",
    border: "border-violet-200",
  },
  invoice_depo_diterima: {
    bg: "bg-cyan-50 text-cyan-700 border-cyan-200 shadow-cyan-100",
    text: "text-cyan-700",
    border: "border-cyan-200",
  },
  siap_diteruskan_penagihan: {
    bg: "bg-orange-50 text-orange-700 border-orange-200 shadow-orange-100",
    text: "text-orange-700",
    border: "border-orange-200",
  },
  selesai: {
    bg: "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-emerald-100",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
};

const RepairStatusBadge: React.FC<RepairStatusBadgeProps> = ({ status }) => {
  const meta = STATUS_COLORS[status] || STATUS_COLORS.invoice_diterima;
  const label = STATUS_LABELS[status] || "Tidak Dikenal";

  return (
    <span
      id={`badge-repair-status-${status}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-full border shadow-sm ${meta.bg}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
};

export default RepairStatusBadge;
