/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { RepairCase } from "../../types/repair";
import { formatRupiah, hitungTagihanCustomer } from "../../utils/repairHelpers";
import { DollarSign, Percent, Receipt, Smile, AlertTriangle } from "lucide-react";

interface RepairFinancialSummaryProps {
  kasus: RepairCase;
}

const RepairFinancialSummary: React.FC<RepairFinancialSummaryProps> = ({ kasus }) => {
  const nominalTagihan = hitungTagihanCustomer(kasus);

  // Determine helper message based on state
  let calcExplain = "";
  let icon = <Smile className="w-5 h-5 text-emerald-500" />;
  let bgClass = "bg-slate-50 border-slate-100";

  if (kasus.status === "invoice_diterima") {
    calcExplain = "Invoice diterima, belum ada pengajuan waive.";
    icon = <AlertTriangle className="w-5 h-5 text-slate-400" />;
    bgClass = "bg-slate-100/50 border-slate-200/50";
  } else if (kasus.jawabanPelayaran === "tolak") {
    calcExplain = "Pengajuan waiving DITOLAK full oleh pelayaran. Tagihan penuh diteruskan ke Customer.";
    icon = <AlertTriangle className="w-5 h-5 text-orange-500" />;
    bgClass = "bg-orange-50/50 border-orange-200/50";
  } else if (kasus.jawabanPelayaran === "setuju_semua") {
    calcExplain = "Waive DISETUJUI penuh oleh pelayaran. Tidak ada tagihan ke Customer (Rp 0).";
    icon = <Smile className="w-5 h-5 text-emerald-500 animate-bounce" />;
    bgClass = "bg-emerald-50/50 border-emerald-200/50";
  } else if (kasus.jawabanPelayaran === "setuju_sebagian") {
    if (kasus.nominalInvoiceDepo !== null) {
      calcExplain = `Setuju sebagian. Refund Depo Diterima: ${formatRupiah(kasus.nominalInvoiceDepo)}. Selisih tagihan ke Customer: Rp ${formatRupiah(nominalTagihan)}.`;
    } else {
      calcExplain = `Setuju sebagian. Waive pelayaran disetujui: ${formatRupiah(kasus.nominalDisetujuiWaive)}. Menunggu konfirmasi penyesuaian depo.`;
    }
    icon = <Percent className="w-5 h-5 text-blue-500" />;
    bgClass = "bg-blue-50/40 border-blue-200/40";
  }

  return (
    <div id={`repair-fin-summary-${kasus.id}`} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-slate-500" />
          Ringkasan Keuangan
        </h3>
        <span className="text-[10px] font-mono text-slate-400">ID Kasus: {kasus.id.slice(0, 15)}...</span>
      </div>

      <div className="space-y-3">
        {/* ROW 1: Repair Invoice Initial */}
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500 flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5 text-slate-400" />
            Total Invoice Repair
          </span>
          <span className="font-semibold text-slate-900 font-mono">
            {formatRupiah(kasus.nominalInvoice)}
          </span>
        </div>

        {/* ROW 2: Nominal Waived */}
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">Nominal Waive Pelayaran</span>
          <span className="font-semibold text-sky-600 font-mono">
            {kasus.nominalDisetujuiWaive !== null ? formatRupiah(kasus.nominalDisetujuiWaive) : "-"}
          </span>
        </div>

        {/* ROW 3: Refund depo received */}
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">Refund Depo Diterima</span>
          <span className="font-semibold text-purple-600 font-mono">
            {kasus.nominalInvoiceDepo !== null ? formatRupiah(kasus.nominalInvoiceDepo) : "-"}
          </span>
        </div>

        {/* ROW 4: Tagihan Ke Customer (Grand Total) */}
        <div className="flex justify-between items-center py-2 px-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
          <span className="font-bold text-slate-700">Tagihan ke Customer</span>
          <span className="font-extrabold text-slate-900 font-mono text-sm">
            {formatRupiah(nominalTagihan)}
          </span>
        </div>
      </div>

      {/* Explanatory footer box */}
      <div className={`p-3 rounded-xl border flex gap-2 items-start text-[10px] leading-relaxed text-slate-600 ${bgClass}`}>
        <div className="mt-0.5 shrink-0">{icon}</div>
        <div>
          <p className="font-bold text-slate-800">Status Perhitungan</p>
          <p className="text-slate-500">{calcExplain}</p>
        </div>
      </div>
    </div>
  );
};

export default RepairFinancialSummary;
