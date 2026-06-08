/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from "react";
import {
  RepairCase,
  KontainerCaseItem,
  MasterCustomer,
  MasterPelayaran,
  MasterDepo,
  RepairTemplate
} from "../types/repair";
import { formatRupiah, formatLocalDate, substituteTemplateVariables } from "../utils/repairHelpers";
import RepairStatusBadge from "../components/repair/RepairStatusBadge";
import {
  ArrowLeft,
  Calendar,
  Layers,
  ChevronRight,
  CheckCircle,
  FileText,
  Mail,
  User,
  Clock,
  Check,
  ChevronDown,
  Info,
  Sliders,
  Copy,
  Edit2,
  Ship,
  MapPin,
  ClipboardCheck,
  CheckSquare,
  Square,
  UserCheck
} from "lucide-react";

interface RepairDetailProps {
  kasus: RepairCase;
  customers: MasterCustomer[];
  pelayarans: MasterPelayaran[];
  depos: MasterDepo[];
  user: any;
  onUpdateCase: (kasus: RepairCase) => Promise<void>;
  onBackList: () => void;
  onShowToast: (msg: string, type: "success" | "error" | "info") => void;
}

export default function RepairDetail({
  kasus,
  customers,
  pelayarans,
  depos,
  user,
  onUpdateCase,
  onBackList,
  onShowToast,
}: RepairDetailProps) {
  // Configurable Signature Stored in LocalStorage
  const [namaPenandatangan, setNamaPenandatangan] = useState(
    localStorage.getItem("signatory_name") || user?.displayName || "Andi Wijaya"
  );
  const [jabatanPenandatangan, setJabatanPenandatangan] = useState(
    localStorage.getItem("signatory_role") || "Kasi Administrasi Logistik & Penagihan"
  );
  const [lokasiPenandatangan, setLokasiPenandatangan] = useState(
    localStorage.getItem("signatory_loc") || "Jakarta"
  );

  // Expanded container settings row
  const [editingContainerId, setEditingContainerId] = useState<string | null>(null);

  // Sub-editor fields inside selected container row
  const [keputusanWaive, setKeputusanWaive] = useState<"menunggu" | "ditolak" | "disetujui_penuh" | "disetujui_sebagian">("menunggu");
  const [nominalDisetujuiWaive, setNominalDisetujuiWaive] = useState<string>("");
  const [catatanKeputusan, setCatatanKeputusan] = useState<string>("");
  const [nominalRefundAktualDepo, setNominalRefundAktualDepo] = useState<string>("");
  const [nominalTagihanCustomer, setNominalTagihanCustomer] = useState<string>("");
  const [statusKontainer, setStatusKontainer] = useState<string>("menunggu_keputusan");

  // Template preview modal states
  const [generatedDocPreview, setGeneratedDocPreview] = useState<{
    title: string;
    content: string;
    type: string;
  } | null>(null);

  // General Status stepper array
  const statusSesiList: { status: string; label: string }[] = [
    { status: "invoice_diterima", label: "Invoice Diterima" },
    { status: "dokumen_dikumpulkan", label: "Dokumen Dikumpulkan" },
    { status: "waive_diajukan", label: "Waive Diajukan" },
    { status: "menunggu_jawaban_pelayaran", label: "Menunggu CS Pelayaran" },
    { status: "jawaban_diterima", label: "Jawaban Diterima" },
    { status: "refund_diajukan", label: "Refund Diajukan Depo" },
    { status: "menunggu_invoice_depo", label: "Menunggu Invoice Depo" },
    { status: "invoice_depo_diterima", label: "Invoice Depo Diterima" },
    { status: "siap_diteruskan_penagihan", label: "Siap Penagihan" },
    { status: "selesai", label: "Selesai" },
  ];

  // Helper entity resolution
  const customer = customers.find((c) => c.id === kasus.customerId);
  const pelayaran = pelayarans.find((p) => p.id === kasus.pelayaranId);
  const depo = depos.find((d) => d.id === kasus.depoId);

  // Calculation summaries
  const totalBiayaRepairOriginal = kasus.kontainers.reduce((acc, curr) => acc + (curr.totalInvoice || 0), 0);
  const totalWaiveDisetujui = kasus.kontainers.reduce((acc, curr) => acc + (curr.nominalDisetujuiWaive || 0), 0);
  const totalRefundAktualDepo = kasus.kontainers.reduce((acc, curr) => acc + (curr.nominalRefundAktualDepo || 0), 0);
  const totalAkhirTagihanCustomer = kasus.kontainers.reduce((acc, curr) => acc + (curr.nominalTagihanCustomer || 0), 0);

  // Logging utility inside detail
  const appendLog = (note: string): any[] => {
    const timestamp = Date.now();
    const newLog = {
      id: `log-${timestamp}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp,
      userId: user?.uid || "system",
      userName: user?.displayName || "Staf Pajak & Logistik",
      note,
    };
    return [newLog, ...(kasus.activityLogs || [])];
  };

  // Change general state of entire case safely
  const handleUpdateCaseStatus = async (nextStatus: string) => {
    try {
      const updatedLogs = appendLog(`Status kasus diubah menjadi: [${nextStatus.replace(/_/g, " ").toUpperCase()}].`);
      const updatedCase: RepairCase = {
        ...kasus,
        statusKasus: nextStatus as any,
        activityLogs: updatedLogs,
        updatedAt: Date.now(),
      };
      await onUpdateCase(updatedCase);
      onShowToast(`Progres kasus diperbarui ke: ${nextStatus.replace(/_/g, " ").toUpperCase()}`, "success");
    } catch (err: any) {
      onShowToast(`Gagal merubah status: ${err.message}`, "error");
    }
  };

  // Toggle checklist item has been collected
  const handleToggleDocChecklist = async (type: "waive" | "refund", itemId: string) => {
    try {
      if (type === "waive") {
        const nextList = (kasus.checklistDokumenWaive || []).map((doc) =>
          doc.id === itemId ? { ...doc, sudahAda: !doc.sudahAda } : doc
        );
        const updatedCase: RepairCase = {
          ...kasus,
          checklistDokumenWaive: nextList,
          updatedAt: Date.now(),
        };
        await onUpdateCase(updatedCase);
      } else {
        const nextList = (kasus.checklistDokumenRefund || []).map((doc) =>
          doc.id === itemId ? { ...doc, sudahAda: !doc.sudahAda } : doc
        );
        const updatedCase: RepairCase = {
          ...kasus,
          checklistDokumenRefund: nextList,
          updatedAt: Date.now(),
        };
        await onUpdateCase(updatedCase);
      }
      onShowToast("Checklist kelengkapan berkas berhasil diperbarui", "success");
    } catch (err: any) {
      onShowToast(`Gagal merubah checklist: ${err.message}`, "error");
    }
  };

  // Trigger inline container state updates
  const handleOpenContainerEditor = (row: KontainerCaseItem) => {
    setEditingContainerId(row.id);
    setKeputusanWaive(row.keputusanWaive);
    setNominalDisetujuiWaive(String(row.nominalDisetujuiWaive || ""));
    setCatatanKeputusan(row.catatanKeputusan || "");
    setNominalRefundAktualDepo(String(row.nominalRefundAktualDepo || ""));
    setNominalTagihanCustomer(String(row.nominalTagihanCustomer || ""));
    setStatusKontainer(row.statusKontainer);
  };

  const handleSaveContainerState = async () => {
    if (!editingContainerId) return;

    try {
      const nextContainers = kasus.kontainers.map((k) => {
        if (k.id === editingContainerId) {
          const approvedWaive = Number(nominalDisetujuiWaive) || 0;
          const actualRefund = Number(nominalRefundAktualDepo) || 0;
          const userInvoice = Number(nominalTagihanCustomer) || 0;

          return {
            ...k,
            keputusanWaive,
            nominalDisetujuiWaive: keputusanWaive === "disetujui_penuh" ? k.totalInvoice : (keputusanWaive === "ditolak" ? 0 : approvedWaive),
            catatanKeputusan,
            nominalRefundAktualDepo: actualRefund,
            nominalTagihanCustomer: userInvoice,
            statusKontainer,
          };
        }
        return k;
      });

      // Recalculate automatic penagihan if done
      const isStillPending = nextContainers.some((c) => c.statusKontainer !== "selesai" && c.statusKontainer !== "refund_selesai");
      const nextGeneralState = !isStillPending ? "selesai" : kasus.statusKasus;

      const updatedCase: RepairCase = {
        ...kasus,
        kontainers: nextContainers,
        statusKasus: nextGeneralState,
        activityLogs: appendLog(`Data logistik & pemutusan biaya Kontainer ${kasus.kontainers.find((c) => c.id === editingContainerId)?.nomorKontainer} diperbarui.`),
        updatedAt: Date.now(),
      };

      await onUpdateCase(updatedCase);
      setEditingContainerId(null);
      onShowToast("Status kontainer berhasil diperbarui", "success");
    } catch (err: any) {
      onShowToast(`Gagal memperbarui status box: ${err.message}`, "error");
    }
  };

  // Substitute signature properties & generate draf templates
  const handleCompileDocument = (type: "email_waive" | "email_refund" | "suratkuasa_waive" | "suratkuasa_refund") => {
    let rawTemplate = "";

    // Store signature configuration
    localStorage.setItem("signatory_name", namaPenandatangan);
    localStorage.setItem("signatory_role", jabatanPenandatangan);
    localStorage.setItem("signatory_loc", lokasiPenandatangan);

    // Dynamic Default Templates
    if (type === "email_waive") {
      rawTemplate = `Kepada Yth. CS Pelayaran {nama_pelayaran}
U.p. Bagian Penanganan Klaim & Equipment Kontainer

Perihal: Pengajuan Banding Waiving Biaya Perbaikan (Repair) Kontainer
No. BL: {nomor_bl} / No. Jaminan Aju: {nomor_aju}

Dengan hormat,

Sehubungan dengan selesainya pembongkaran muatan importasi atas nama Customer kami, {nama_customer}, dengan rincian dokumen sebagai berikut:
- Nomor Bill of Lading: {nomor_bl}
- Nomor Aju Behandle: {nomor_aju}
- Jumlah Unit/Box: {jumlah_box} Box Kontainer
- Depo Penimbunan Banding: {nama_depo}

Bersama ini kami informasikan rincian tagihan perbaikan kontainer yang diterbitkan pihak Depo sebesar atau senilai total {nominal_invoice_total} ({nominal_invoice_total_terbilang}). Berdasarkan peninjauan teknis di lapangan, kerusakan kontainer tersebut di atas merupakan gesekan wajar operasional kapal (wear and tear/normal handling).

Oleh sebab itu, mewakili customer, kami memohon kesediaan Management {nama_pelayaran} untuk memberikan persetujuan Pembebasan/Keringanan Biaya (Waive) penuh maupun keringanan biaya perbaikan kontainer ini.

Sebagai lampiran kelengkapan berkas, kami sertakan:
1. Copy Bill of Lading (B/L)
2. Estimasi Penilaian Kerusakan (EIR / Invoice Depo)
3. Surat Kuasa Representasi Pajak yang Sah

Kami harap permohonan koordinasi ini dapat diproses dengan baik. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.


Hormat kami,
{nama_customer_penanggung_jawab} - Pajak Internasional
Representasi Logistik & Behandle Utama
{jabatan_penandatangan}
[Tanda tangan digital via {lokasi_penandatangan}]`;
    } else if (type === "email_refund") {
      rawTemplate = `Kepada Yth. Management Depo {nama_depo}
U.p. Divisi Refund & Jaminan Importasi

Perihal: Klaim Pengembalian Sisa Pembayaran Jaminan (Refund) Repair Kontainer
No. BL: {nomor_bl} / No. Jaminan Aju: {nomor_aju}

Dengan hormat,

Sehubungan dengan permohonan waiving biaya perbaikan kontainer yang diwakili oleh kami atas customer {nama_customer} untuk No. BL: {nomor_bl}, pihak Pelayaran {nama_pelayaran} secara resmi menyetujui waiving sebagian/seluruh beban perbaikan sebesar {nominal_waive_disetujui}.

Berdasarkan keputusan resmi tersebut, kami sampaikan bahwa terjadi kelebihan pembayaran biaya perbaikan kontainer (jaminan) sebesar kelebihan tersebut. Syarat administrasi kami lampirkan bertahap.

Oleh karena itu, kami memohon agar pihak Depo {nama_depo} segera memproses pengembalian dana (refund) jaminan ke rekening utama perwakilan kami.

Demikian permohonan pengajuan refund ini kami sampaikan. Atas proses verifikasi dan kerjasamanya kami ucapkan terima kasih.


Hormat kami,
{nama_customer_penanggung_jawab}
{jabatan_penandatangan}
{lokasi_penandatangan}, {tanggal_sekarang}`;
    } else if (type === "suratkuasa_waive") {
      rawTemplate = `SURAT KUASA JAMINAN REPAIR (WAIVING REPRESENTATIVE)
Nomor Register Internal/Klaim: {nomor_aju}-REPAIR-WAIVE

Yang bertanda tangan di bawah ini:
Nama    : {nama_customer_penanggung_jawab}
Jabatan : {jabatan_penandatangan}
Bertindak sepenuhnya atas nama perusahaan Representasi Customer {nama_customer}.

Dengan ini memberikan KUASA DAN WEWENANG KHUSUS kepada:
Nama    : Staf Penanganan Kepabeanan & Logistik Bulat
Jabatan : Koordinator Lapangan Behandle Utama TaxDesk

Untuk bertindak secara hukum mengurus pengajuan, penandatanganan kesepakatan banding, negosiasi waiving, penyerahan berkas verifikasi EIR, ke Agen Pelayaran {nama_pelayaran} atas kontainer impor dari nomor B/L {nomor_bl} yang ditempatkan di Depo {nama_depo}.

Demikian Surat Kuasa ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya dan penuh tanggung jawab.

Dibuat di  : {lokasi_penandatangan}
Pada tanggal: {tanggal_sekarang}

Penerima Kuasa,                    Pemberi Kuasa,


-----------------                  -----------------
TaxDesk Team                       {nama_customer_penanggung_jawab}
                                   ({jabatan_penandatangan})`;
    } else if (type === "suratkuasa_refund") {
      rawTemplate = `SURAT KUASA ADMINISTRASI PENGEMBALIAN DANA REFUND REPAIR
Nomor Register: {nomor_aju}-REPAIR-REFUND

Yang bertandatangan di bawah ini:
Nama    : {nama_customer_penanggung_jawab}
Jabatan : {jabatan_penandatangan}
Bertindak mewakili korporasi legal {nama_customer}.

Memberikan KUASA PENUH untuk mengurus penyelesaian, kliring berkas kuitansi asli, koordinasi pencocokan saldo, serta penagihan transfer refund jaminan atas kerusakan kontainer pada No. B/L: {nomor_bl} kepada manajemen keuangan Depo {nama_depo}.

Surat Kuasa administrasi ini tuntas berlaku sejak tanggal penandatanganan hingga rekening kliring terisi penuh.

Ditetapkan di : {lokasi_penandatangan}
Hari & Tanggal : {tanggal_sekarang}

Pemberi Kuasa,                    Penerima Kuasa,


----------------                  ----------------
{nama_customer_penanggung_jawab}  Staf Finance TaxDesk`;
    }

    // Substitute tokens using actual values
    const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const formattedTotal = formatRupiah(totalBiayaRepairOriginal);
    const formattedWaive = formatRupiah(totalWaiveDisetujui);

    const compiled = rawTemplate
      .replace(/{nama_customer}/g, customer?.nama || "Customer Umum")
      .replace(/{nama_pelayaran}/g, pelayaran?.nama || "Pelayaran")
      .replace(/{nama_depo}/g, depo?.nama || "Depo")
      .replace(/{nomor_bl}/g, kasus.nomorBL)
      .replace(/{nomor_aju}/g, kasus.nomorAju)
      .replace(/{jumlah_box}/g, String(kasus.kontainers.length))
      .replace(/{nominal_invoice_total}/g, formattedTotal)
      .replace(/{nominal_invoice_total_terbilang}/g, "terlampir dalam kuitansi EIR")
      .replace(/{nominal_waive_disetujui}/g, formattedWaive)
      .replace(/{nama_customer_penanggung_jawab}/g, namaPenandatangan)
      .replace(/{jabatan_penandatangan}/g, jabatanPenandatangan)
      .replace(/{lokasi_penandatangan}/g, lokasiPenandatangan)
      .replace(/{tanggal_sekarang}/g, today);

    setGeneratedDocPreview({
      title: type.toUpperCase().replace(/_/g, " "),
      content: compiled,
      type,
    });
  };

  const handleCopyToClipboard = () => {
    if (!generatedDocPreview) return;
    navigator.clipboard.writeText(generatedDocPreview.content);
    onShowToast("Dokumen berhasil disalin ke clipboard", "success");
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={onBackList}
            className="p-1 px-2.5 bg-slate-50 hover:bg-slate-150 text-slate-500 rounded-xl border border-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4.5 h-4.5 inline mr-1" />
            <span className="text-xs font-bold">Kembali</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-slate-900 uppercase">
                Kasus: AJU-{kasus.nomorAju}
              </h1>
              <span className="text-[10px] bg-blue-50 text-blue-600 font-extrabold px-2 py-0.5 rounded border border-blue-150">
                BL-{kasus.nomorBL}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Customer: <strong className="text-slate-600">{customer?.nama || "Umum"}</strong>
            </p>
          </div>
        </div>

        {/* Action transitions drop downs */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={kasus.statusKasus}
              onChange={(e) => handleUpdateCaseStatus(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-bold focus:outline-none"
            >
              {statusSesiList.map((step) => (
                <option key={step.status} value={step.status}>
                  Pindahkan ke: {step.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ACTIVE PROCESS STEPPER */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-sm overflow-x-auto">
        <div className="flex justify-between items-center min-w-[900px] relative">
          <div className="absolute left-4 right-4 h-0.5 bg-slate-100 top-4 z-0" />
          {statusSesiList.map((step, idx) => {
            const currentIdx = statusSesiList.findIndex((s) => s.status === kasus.statusKasus);
            const isFinished = idx < currentIdx;
            const isCurrent = idx === currentIdx;

            return (
              <div key={step.status} className="flex flex-col items-center z-10 space-y-1.5 flex-1 select-none">
                <span
                  className={`w-8.5 h-8.5 rounded-full flex items-center justify-center font-mono font-bold text-xs border transition-all ${
                    isFinished
                      ? "bg-emerald-600 text-white border-emerald-600 animate-pulse-slow"
                      : isCurrent
                      ? "bg-blue-600 text-white border-blue-600 ring-4 ring-blue-50"
                      : "bg-white text-slate-400 border-slate-200"
                  }`}
                >
                  {isFinished ? <Check className="w-4.5 h-4.5" /> : idx + 1}
                </span>
                <span
                  className={`text-[9px] font-extrabold uppercase text-center block ${
                    isCurrent ? "text-blue-600" : isFinished ? "text-slate-700" : "text-slate-450"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COLS 1 & 2: WORKSPACE PANELS */}
        <div className="lg:col-span-2 space-y-6">
          {/* PERSYARATAN & CHECKLISTS DOCUMENTS CARDS */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm space-y-4">
            <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
              <ClipboardCheck className="w-4.5 h-4.5 text-blue-500" />
              <span>Kelengkapan Berkas Persyaratan</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Shipping Line checklist */}
              <div className="space-y-3 p-4 bg-slate-50/50 border rounded-xl">
                <div className="flex items-center gap-2">
                  <Ship className="w-4 h-4 text-blue-500" />
                  <span className="text-xs font-bold text-slate-750">Persyaratan Waive ({pelayaran?.nama || "Pelayaran"})</span>
                </div>
                <div className="space-y-2 max-h-[160px] overflow-y-auto">
                  {kasus.checklistDokumenWaive && kasus.checklistDokumenWaive.length > 0 ? (
                    kasus.checklistDokumenWaive.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => handleToggleDocChecklist("waive", doc.id)}
                        className="w-full flex items-center gap-2.5 text-left text-xs bg-white p-2 rounded-lg border border-slate-150 hover:bg-slate-50 transition-colors"
                      >
                        {doc.sudahAda ? (
                          <CheckSquare className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                        )}
                        <span className={`flex-1 font-semibold ${doc.sudahAda ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                          {doc.namaDokumen}
                        </span>
                        {doc.wajib && (
                          <span className="text-[8.5px] font-black uppercase text-red-500">Wajib</span>
                        )}
                      </button>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">No checklist seeded or required.</p>
                  )}
                </div>
              </div>

              {/* Depo list checklist */}
              <div className="space-y-3 p-4 bg-slate-50/50 border rounded-xl">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-purple-500" />
                  <span className="text-xs font-bold text-slate-750">Persyaratan Refund ({depo?.nama || "Depo"})</span>
                </div>
                <div className="space-y-2 max-h-[160px] overflow-y-auto">
                  {kasus.checklistDokumenRefund && kasus.checklistDokumenRefund.length > 0 ? (
                    kasus.checklistDokumenRefund.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => handleToggleDocChecklist("refund", doc.id)}
                        className="w-full flex items-center gap-2.5 text-left text-xs bg-white p-2 rounded-lg border border-slate-150 hover:bg-slate-50 transition-colors"
                      >
                        {doc.sudahAda ? (
                          <CheckSquare className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                        )}
                        <span className={`flex-1 font-semibold ${doc.sudahAda ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                          {doc.namaDokumen}
                        </span>
                        {doc.wajib && (
                          <span className="text-[8.5px] font-black uppercase text-red-500">Wajib</span>
                        )}
                      </button>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">No refund checklist required.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* DYNAMIC DOCUMENT GENERATOR */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm space-y-4">
            <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
              <FileText className="w-4.5 h-4.5 text-blue-500" />
              <span>Sistem Pembuatan & Generator Dokumen Mandiri</span>
            </h2>

            {/* Signature customizers */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-550 block">Nama Penandatangan</label>
                <input
                  type="text"
                  value={namaPenandatangan}
                  onChange={(e) => setNamaPenandatangan(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border rounded-md bg-white font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-550 block">Jabatan Resmi</label>
                <input
                  type="text"
                  value={jabatanPenandatangan}
                  onChange={(e) => setJabatanPenandatangan(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border rounded-md bg-white font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-550 block">Lokasi Cetak</label>
                <input
                  type="text"
                  value={lokasiPenandatangan}
                  onChange={(e) => setLokasiPenandatangan(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border rounded-md bg-white"
                />
              </div>
            </div>

            {/* Document options trigger buttons */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => handleCompileDocument("email_waive")}
                className="p-3 bg-slate-55 text-slate-800 border hover:bg-slate-100 rounded-xl text-left text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <Mail className="w-4 h-4 text-blue-500 mb-1" />
                <span>Format Surel Waiving</span>
              </button>

              <button
                type="button"
                onClick={() => handleCompileDocument("email_refund")}
                className="p-3 bg-slate-55 text-slate-800 border hover:bg-slate-100 rounded-xl text-left text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <Mail className="w-4 h-4 text-purple-500 mb-1" />
                <span>Format Surel Refund</span>
              </button>

              <button
                type="button"
                onClick={() => handleCompileDocument("suratkuasa_waive")}
                className="p-3 bg-slate-55 text-slate-800 border hover:bg-slate-100 rounded-xl text-left text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-emerald-500 mb-1" />
                <span>Format SK Waiving</span>
              </button>

              <button
                type="button"
                onClick={() => handleCompileDocument("suratkuasa_refund")}
                className="p-3 bg-slate-55 text-slate-800 border hover:bg-slate-100 rounded-xl text-left text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-amber-500 mb-1" />
                <span>Format SK Refund</span>
              </button>
            </div>

            {/* Generated document preview box */}
            {generatedDocPreview && (
              <div className="border border-slate-200 rounded-xl overflow-hidden mt-4 animate-fade-in bg-slate-950 text-slate-200">
                <div className="flex justify-between items-center px-4 py-2 bg-slate-900 border-b border-slate-800">
                  <span className="text-[10px] font-extrabold font-mono tracking-wider text-slate-400">
                    PRAPINJAU DOKUMEN: {generatedDocPreview.title}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopyToClipboard}
                      className="p-1 px-2.5 bg-slate-800 hover:bg-slate-750 text-white rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Salin</span>
                    </button>
                  </div>
                </div>
                <div className="p-5 font-mono text-[11px] whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto">
                  {generatedDocPreview.content}
                </div>
              </div>
            )}
          </div>

          {/* MASTER CONTAINERS LIST TABLE */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm space-y-4">
            <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
              <Layers className="w-4.5 h-4.5 text-blue-500" />
              <span>Daftar Kontainer & Formulir Keputusan Logistik</span>
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-medium text-slate-600 border-collapse table-auto">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-4 font-mono">No. Kontainer</th>
                    <th className="py-2.5 px-4 text-right">Biaya Awal</th>
                    <th className="py-2.5 px-4 text-center">Waiving</th>
                    <th className="py-2.5 px-4 text-center">Refund Depo</th>
                    <th className="py-2.5 px-4 text-center">Tagihan Cust</th>
                    <th className="py-2.5 px-4 text-center">Status Box</th>
                    <th className="py-2.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {kasus.kontainers.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-bold text-slate-800 uppercase">{row.nomorKontainer}</td>
                      <td className="py-3 px-4 text-right">{formatRupiah(row.totalInvoice || 0)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          row.keputusanWaive === "disetujui_penuh"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-150"
                            : row.keputusanWaive === "ditolak"
                            ? "bg-red-50 text-red-700 border"
                            : "bg-slate-100 text-slate-500"
                        }`}>
                          {row.keputusanWaive} ({formatRupiah(row.nominalDisetujuiWaive || 0)})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700">
                        {formatRupiah(row.nominalRefundAktualDepo || 0)}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-blue-600">
                        {formatRupiah(row.nominalTagihanCustomer || 0)}
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                          row.statusKontainer === "selesai" || row.statusKontainer === "refund_selesai"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-blue-50 text-blue-700"
                        }`}>
                          {row.statusKontainer.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-sans">
                        <button
                          type="button"
                          onClick={() => handleOpenContainerEditor(row)}
                          className="p-1 px-2.5 bg-slate-100 border text-slate-600 hover:bg-slate-200 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Pris</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* In-place block container editor */}
            {editingContainerId && (
              <div className="mt-4 p-5 bg-blue-50/20 border border-blue-200/80 rounded-xl space-y-4 animate-slide-down">
                <div className="flex justify-between items-center border-b border-blue-105 pb-2">
                  <h3 className="text-xs font-bold text-blue-800">
                    Modifikasi Keputusan Box: {kasus.kontainers.find((c) => c.id === editingContainerId)?.nomorKontainer}
                  </h3>
                  <button
                    onClick={() => setEditingContainerId(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-extrabold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {/* Keputusan Waive */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600 block">Status Waiving Pelayaran</label>
                    <select
                      value={keputusanWaive}
                      onChange={(e) => setKeputusanWaive(e.target.value as any)}
                      className="w-full text-xs px-2.5 py-1.5 border rounded bg-white text-slate-700"
                    >
                      <option value="menunggu">Menunggu Keputusan</option>
                      <option value="ditolak">Ditolak Pelayaran</option>
                      <option value="disetujui_penuh">Disetujui Penuh (100%)</option>
                      <option value="disetujui_sebagian">Disetujui Sebagian</option>
                    </select>
                  </div>

                  {/* Nominal Waive Disetujui */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600 block">Nominal Waive Disetujui (Rp)</label>
                    <input
                      type="number"
                      disabled={keputusanWaive !== "disetujui_sebagian"}
                      value={nominalDisetujuiWaive}
                      onChange={(e) => setNominalDisetujuiWaive(e.target.value)}
                      className="w-full text-xs px-2.5 py-1 border rounded bg-white text-slate-700 font-mono disabled:opacity-50"
                    />
                  </div>

                  {/* Status Box */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600 block">Status Box Logistik</label>
                    <select
                      value={statusKontainer}
                      onChange={(e) => setStatusKontainer(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 border rounded bg-white text-slate-700"
                    >
                      <option value="menunggu_keputusan">Menunggu Keputusan</option>
                      <option value="proses_waive">Proses Waive Pelayaran</option>
                      <option value="proses_refund">Proses Klaim Depo</option>
                      <option value="proses_tagihan_customer">Proses Tagihan Cust</option>
                      <option value="refund_selesai">Refund Depo Berhasil</option>
                      <option value="selesai">Kasus Selesai (Nihil)</option>
                    </select>
                  </div>

                  {/* Nominal Refund Aktual Depo */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600 block">Nominal Refund Aktual Depo (Rp)</label>
                    <input
                      type="number"
                      value={nominalRefundAktualDepo}
                      onChange={(e) => setNominalRefundAktualDepo(e.target.value)}
                      className="w-full text-xs px-2.5 py-1 border rounded bg-white text-slate-700 font-mono"
                    />
                  </div>

                  {/* Nominal Tagihan Customer */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600 block">Nominal Tagihan Customer (Rp)</label>
                    <input
                      type="number"
                      value={nominalTagihanCustomer}
                      onChange={(e) => setNominalTagihanCustomer(e.target.value)}
                      className="w-full text-xs px-2.5 py-1 border rounded bg-white text-slate-700 font-mono"
                    />
                  </div>

                  {/* Catatan keputusan */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600 block">Rincian Keputusan / EIR</label>
                    <input
                      type="text"
                      placeholder="Contoh: EIR disetujui waive partial..."
                      value={catatanKeputusan}
                      onChange={(e) => setCatatanKeputusan(e.target.value)}
                      className="w-full text-xs px-2.5 py-1 border rounded bg-white text-slate-700"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingContainerId(null)}
                    className="px-3 py-1.5 border text-slate-500 rounded text-xs hover:bg-white"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveContainerState}
                    className="px-3.5 py-1.5 bg-blue-600 text-white rounded text-xs font-bold"
                  >
                    Simpan Perubahan Box
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* COL 3: GENERAL SUMMARIES COLUMN */}
        <div className="space-y-6">
          {/* HEADER PARAMETERS CARD */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-850 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-2">
              <Info className="w-4.5 h-4.5 text-blue-500" />
              <span>Detail Sesi Berkas</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-450">Tanggal Upload</span>
                <span className="font-semibold text-slate-705">{formatLocalDate(kasus.createdAt || Date.now())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-450">Nomor Aju BC</span>
                <span className="font-mono font-bold text-slate-800">{kasus.nomorAju}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-450">Bill of Lading</span>
                <span className="font-mono font-bold text-slate-705">{kasus.nomorBL}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-450">Customer</span>
                <span className="font-medium text-slate-800">{customer?.nama || "Umum"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-450">Shipping Agent</span>
                <span className="font-medium text-slate-850">{pelayaran?.nama || "Umum"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-450">Depo Lapangan</span>
                <span className="font-medium text-slate-800">{depo?.nama || "Umum"}</span>
              </div>
            </div>
          </div>

          {/* FINANCIAL SUMMARY COUNTERS */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-850 text-white rounded-2xl border p-5 shadow-lg space-y-4">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-450 border-b border-white/5 pb-2">
              Bagan Kalkulasi Biaya repair
            </h3>

            <div className="space-y-3.5 text-xs font-mono font-semibold">
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Total Tagihan Awal Depo</span>
                <span>{formatRupiah(totalBiayaRepairOriginal)}</span>
              </div>
              <div className="flex justify-between text-emerald-450">
                <span className="text-slate-400 font-sans">Total Waive Disetujui (Pelayaran)</span>
                <span>-{formatRupiah(totalWaiveDisetujui)}</span>
              </div>
              <div className="flex justify-between text-purple-400">
                <span className="text-slate-400 font-sans font-medium">Refund Jaminan Depo</span>
                <span>-{formatRupiah(totalRefundAktualDepo)}</span>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                <span className="text-xs font-black uppercase text-slate-300 font-sans block">Sisa Beban Penagihan</span>
                <span className="text-sm font-extrabold text-blue-400">{formatRupiah(totalAkhirTagihanCustomer)}</span>
              </div>
            </div>
          </div>

          {/* CHRONOLOGICAL EVENTS STREAM */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-sm space-y-4 text-xs font-semibold text-slate-700">
            <h3 className="text-xs font-bold text-slate-850 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-2">
              <Clock className="w-4.5 h-4.5 text-slate-400" />
              <span>Log Alur Kasus ({kasus.activityLogs?.length || 0})</span>
            </h3>

            <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
              {kasus.activityLogs && kasus.activityLogs.length > 0 ? (
                kasus.activityLogs.map((log) => (
                  <div key={log.id} className="border-l-2 border-slate-150 pl-3 space-y-1">
                    <div className="flex justify-between text-[10px] font-mono text-slate-400">
                      <span>{log.userName}</span>
                      <span>{formatLocalDate(new Date(log.timestamp).toISOString())}</span>
                    </div>
                    <p className="text-[11px] font-sans text-slate-600 leading-normal">{log.note}</p>
                  </div>
                ))
              ) : (
                <p className="text-[11px] text-slate-400 italic">No activity registered.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
