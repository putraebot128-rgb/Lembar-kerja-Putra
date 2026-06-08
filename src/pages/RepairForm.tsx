/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from "react";
import { RepairCase, KontainerCaseItem, MasterCustomer, MasterPelayaran, MasterDepo } from "../types/repair";
import { validateContainerNumber, formatRupiah } from "../utils/repairHelpers";
import {
  FileText,
  Plus,
  Trash2,
  ArrowLeft,
  Loader2,
  Check,
  AlertCircle,
  Hash,
  Ship,
  MapPin,
  ChevronDown
} from "lucide-react";

interface RepairFormProps {
  userId: string;
  editingCase: RepairCase | null;
  customers: MasterCustomer[];
  pelayarans: MasterPelayaran[];
  depos: MasterDepo[];
  onSave: (caseData: any) => Promise<any>;
  onCancel: () => void;
  onShowToast: (msg: string, type: "success" | "error" | "info") => void;
}

export default function RepairForm({
  userId,
  editingCase,
  customers,
  pelayarans,
  depos,
  onSave,
  onCancel,
  onShowToast,
}: RepairFormProps) {
  // Form Header States
  const [nomorAju, setNomorAju] = useState("");
  const [nomorBL, setNomorBL] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [pelayaranId, setPelayaranId] = useState("");
  const [depoId, setDepoId] = useState("");
  const [catatan, setCatatan] = useState("");

  // Containers collection
  const [kontainers, setKontainers] = useState<KontainerCaseItem[]>([]);

  // Submitting loaders
  const [submitting, setSubmitting] = useState(false);

  // Initialize fields on mount / editingCase update
  useEffect(() => {
    if (editingCase) {
      setNomorAju(editingCase.nomorAju || "");
      setNomorBL(editingCase.nomorBL || "");
      setCustomerId(editingCase.customerId || "");
      setPelayaranId(editingCase.pelayaranId || "");
      setDepoId(editingCase.depoId || "");
      setCatatan(editingCase.catatan || "");
      setKontainers(editingCase.kontainers || []);
    } else {
      setNomorAju("");
      setNomorBL("");
      setCustomerId(customers[0]?.id || "");
      setPelayaranId(pelayarans[0]?.id || "");
      setDepoId(depos[0]?.id || "");
      setCatatan("");
      // Add first container row as default
      const defaultRow: KontainerCaseItem = {
        id: `kont-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        nomorKontainer: "",
        nomorInvoice: "",
        tanggalInvoice: new Date().toISOString().split("T")[0],
        biayaRepair: 0,
        admRepair: 0,
        ppnRepair: 0,
        totalInvoice: 0,
        keputusanWaive: "menunggu",
        nominalDisetujuiWaive: null,
        catatanKeputusan: "",
        nominalRefundAktualDepo: null,
        nominalTagihanCustomer: null,
        statusKontainer: "menunggu_keputusan",
      };
      setKontainers([defaultRow]);
    }
  }, [editingCase, customers, pelayarans, depos]);

  // Handler to add container row
  const handleAddContainerRow = () => {
    const defaultRow: KontainerCaseItem = {
      id: `kont-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      nomorKontainer: "",
      nomorInvoice: "",
      tanggalInvoice: new Date().toISOString().split("T")[0],
      biayaRepair: 0,
      admRepair: 0,
      ppnRepair: 0,
      totalInvoice: 0,
      keputusanWaive: "menunggu",
      nominalDisetujuiWaive: null,
      catatanKeputusan: "",
      nominalRefundAktualDepo: null,
      nominalTagihanCustomer: null,
      statusKontainer: "menunggu_keputusan",
    };
    setKontainers([...kontainers, defaultRow]);
  };

  const handleRemoveContainerRow = (id: string) => {
    if (kontainers.length === 1) {
      onShowToast("Minimal harus mendaftarkan satu kontainer", "error");
      return;
    }
    setKontainers(kontainers.filter((k) => k.id !== id));
  };

  // Handler for container cell update (recalculates totalInvoice automatically)
  const handleContainerCellUpdate = (
    rowId: string,
    field: string,
    value: string | number
  ) => {
    setKontainers((prev) =>
      prev.map((k) => {
        if (k.id === rowId) {
          const updated = { ...k, [field]: value } as any;

          // Convert string to numbers if modifying rates
          if (["biayaRepair", "admRepair", "ppnRepair"].includes(field)) {
            const biaya = Number(updated.biayaRepair) || 0;
            const adm = Number(updated.admRepair) || 0;
            const ppn = Number(updated.ppnRepair) || 0;
            updated.totalInvoice = biaya + adm + ppn;
          }

          return updated;
        }
        return k;
      })
    );
  };

  // Total accumulative sum preview
  const totalBiayaRepairAll = kontainers.reduce((acc, curr) => acc + (curr.totalInvoice || 0), 0);

  // Submit case configuration
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nomorAju.trim()) {
      onShowToast("Nomor Aju wajib diisi", "error");
      return;
    }
    if (!nomorBL.trim()) {
      onShowToast("Nomor BL wajib diisi", "error");
      return;
    }
    if (!customerId) {
      onShowToast("Customer / WP wajib dipilih", "error");
      return;
    }
    if (!pelayaranId) {
      onShowToast("Pelayaran wajib dipilih", "error");
      return;
    }
    if (!depoId) {
      onShowToast("Depo penimbun wajib dipilih", "error");
      return;
    }

    // Validate container formats
    const invalidBox = kontainers.find((k) => !validateContainerNumber(k.nomorKontainer));
    if (invalidBox) {
      onShowToast(
        `Nomor Kontainer "${invalidBox.nomorKontainer || "Kosong"}" tidak valid. Format harus 4 huruf + 7 angka (Contoh: ABCD1234567).`,
        "error"
      );
      return;
    }

    // Validate cost inputs
    const invalidCost = kontainers.find((k) => (k.biayaRepair || 0) <= 0);
    if (invalidCost) {
      onShowToast(`Nominal Biaya Repair pada Kontainer ${invalidCost.nomorKontainer} harus lebih besar dari Rp 0`, "error");
      return;
    }

    setSubmitting(true);

    try {
      // Find selected pelayaran to seed initial document checklists
      const selectedPelayaran = pelayarans.find((p) => p.id === pelayaranId);
      const isChecklistWaiveInitialized = selectedPelayaran?.persyaratanDokumen?.map((doc) => ({
        ...doc,
        sudahAda: false,
      })) || [];

      // Find selected depo to seed initial refund checklist
      const selectedDepo = depos.find((d) => d.id === depoId);
      const isChecklistRefundInitialized = selectedDepo?.persyaratanRefund?.map((doc) => ({
        ...doc,
        sudahAda: false,
      })) || [];

      const payload: Partial<RepairCase> = {
        nomorAju: nomorAju.trim(),
        nomorBL: nomorBL.trim(),
        customerId,
        pelayaranId,
        depoId,
        catatan: catatan.trim(),
        kontainers: kontainers.map((k) => ({
          ...k,
          nomorKontainer: k.nomorKontainer.replace(/\s+/g, "").toUpperCase(),
          biayaRepair: Number(k.biayaRepair),
          admRepair: Number(k.admRepair),
          ppnRepair: Number(k.ppnRepair),
          totalInvoice: Number(k.totalInvoice),
        })),
      };

      if (!editingCase) {
        // Feed initial progress steps for new record creation
        payload.tanggalPengajuanWaive = null;
        payload.metodePengajuanWaive = null;
        payload.checklistDokumenWaive = isChecklistWaiveInitialized;
        payload.tanggalJawabanPelayaran = null;
        payload.catatanJawabanPelayaran = "";
        payload.tanggalPengajuanRefund = null;
        payload.metodePengajuanRefund = null;
        payload.checklistDokumenRefund = isChecklistRefundInitialized;
        payload.nomorInvoiceDepo = "";
        payload.tanggalInvoiceDepo = null;
        payload.statusPenagihan = "belum";
        payload.tanggalDiteruskankePenagihan = null;
        payload.catatanPenagihan = "";
      } else {
        // Maintain documents checklists if shipping / depo did not change
        if (editingCase.pelayaranId === pelayaranId) {
          payload.checklistDokumenWaive = editingCase.checklistDokumenWaive;
        } else {
          payload.checklistDokumenWaive = isChecklistWaiveInitialized;
        }

        if (editingCase.depoId === depoId) {
          payload.checklistDokumenRefund = editingCase.checklistDokumenRefund;
        } else {
          payload.checklistDokumenRefund = isChecklistRefundInitialized;
        }
      }

      const caseResult = {
        ...(editingCase || {}),
        ...payload,
      };

      await onSave(caseResult);
      onCancel();
    } catch (err: any) {
      console.error(err);
      onShowToast(err.message || "Gagal menyimpan kasus repair", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header action bar */}
      <div className="flex items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
        <button
          onClick={onCancel}
          type="button"
          className="p-1 px-2.5 bg-slate-50 hover:bg-slate-150 text-slate-500 rounded-xl border border-slate-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 inline mr-1" />
          <span className="text-xs font-bold">Kembali</span>
        </button>
        <div>
          <h1 className="text-sm font-bold text-slate-800 uppercase tracking-tight">
            {editingCase ? "Edit Berkas Kasus Repair" : "Daftarkan Kasus Repair Baru"}
          </h1>
          <p className="text-xs text-slate-400">Form pengisian parameter aju bekerjasama dengan relasi Master Customers & Pelayaran</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION 1: HEADER INFO */}
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm space-y-4">
          <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
            <FileText className="w-4.5 h-4.5 text-blue-500" />
            <span>Informasi Pokok Berkas (Header)</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Nomor Aju */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Nomor Aju BC / Behandle *</label>
              <input
                type="text"
                required
                placeholder="Contoh: AJU-09192931-2026"
                value={nomorAju}
                onChange={(e) => setNomorAju(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50 rounded-lg font-semibold"
              />
            </div>

            {/* Nomor Bill of Lading */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Nomor Bill of Lading (B/L) *</label>
              <input
                type="text"
                required
                placeholder="Contoh: COSU930219302"
                value={nomorBL}
                onChange={(e) => setNomorBL(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50 rounded-lg font-mono font-semibold uppercase"
              />
            </div>

            {/* Customer Dropdown */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Wajib Pajak / Customer *</label>
              <select
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white rounded-lg font-semibold"
              >
                <option value="">-- Pilih Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>

            {/* Pelayaran Dropdown */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Agen Pelayaran (Banding Waive) *</label>
              <select
                required
                value={pelayaranId}
                onChange={(e) => setPelayaranId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white rounded-lg font-semibold"
              >
                <option value="">-- Pilih Pelayaran --</option>
                {pelayarans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>

            {/* Depo Dropdown */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Depo Kontainer (Banding Refund) *</label>
              <select
                required
                value={depoId}
                onChange={(e) => setDepoId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white rounded-lg font-semibold"
              >
                <option value="">-- Pilih Depo --</option>
                {depos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nama}
                  </option>
                ))}
              </select>
            </div>

            {/* Memo */}
            <div className="space-y-1 md:col-span-2 lg:col-span-3">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Catatan / Deskripsi Kasus</label>
              <textarea
                placeholder="Spesifikasi perihal kerusakan atau catatan khusus kepabeanan..."
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                rows={2}
                className="w-full text-xs px-3 py-2 border border-slate-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50 rounded-lg font-semibold"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: CONTAINER MANAGER */}
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 flex-wrap gap-2">
            <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
              <Hash className="w-4.5 h-4.5 text-purple-500" />
              <span>Detail Kontainer & Biaya Perbaikan ({kontainers.length})</span>
            </h2>
            <button
              type="button"
              onClick={handleAddContainerRow}
              className="px-3.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Baris Box</span>
            </button>
          </div>

          <div className="space-y-4">
            {kontainers.map((box, index) => (
              <div
                key={box.id}
                className="p-4 bg-slate-50/50 rounded-xl border border-slate-205 relative hover:border-slate-350 transition-all space-y-4"
              >
                {/* Delete Trigger */}
                <button
                  type="button"
                  onClick={() => handleRemoveContainerRow(box.id)}
                  className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pr-8">
                  {/* Container No */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">No. Kontainer #{index + 1} *</label>
                      {box.nomorKontainer && (
                        <span className={`text-[9px] font-black uppercase ${
                          validateContainerNumber(box.nomorKontainer) ? "text-emerald-600" : "text-amber-600"
                        }`}>
                          {validateContainerNumber(box.nomorKontainer) ? "Valid ISO" : "Format Salah"}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: PONU1234567"
                      value={box.nomorKontainer}
                      onChange={(e) => handleContainerCellUpdate(box.id, "nomorKontainer", e.target.value.toUpperCase())}
                      className="w-full text-xs px-2 py-1.5 border border-slate-205 focus:border-blue-500 rounded-lg font-mono font-bold uppercase bg-white"
                    />
                  </div>

                  {/* Invoice No */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">No. Invoice Depo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: INV/XYZ/99"
                      value={box.nomorInvoice}
                      onChange={(e) => handleContainerCellUpdate(box.id, "nomorInvoice", e.target.value)}
                      className="w-full text-xs px-2 py-1.5 border border-slate-205 focus:border-blue-500 rounded-lg font-semibold bg-white"
                    />
                  </div>

                  {/* Invoice Date */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Tanggal Invoice Depo *</label>
                    <input
                      type="date"
                      required
                      value={box.tanggalInvoice}
                      onChange={(e) => handleContainerCellUpdate(box.id, "tanggalInvoice", e.target.value)}
                      className="w-full text-xs px-2 py-1.5 border border-slate-205 focus:border-blue-500 rounded-lg bg-white"
                    />
                  </div>

                  {/* Biaya Repair */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Biaya Perbaikan per Box *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      placeholder="Contoh: 1500000"
                      value={box.biayaRepair || ""}
                      onChange={(e) => handleContainerCellUpdate(box.id, "biayaRepair", Number(e.target.value))}
                      className="w-full text-xs px-2 py-1.5 border border-slate-205 focus:border-blue-500 rounded-lg font-mono font-bold bg-white"
                    />
                  </div>

                  {/* Adm Repair */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">No. Biaya Adm Depo</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Contoh: 100000"
                      value={box.admRepair || ""}
                      onChange={(e) => handleContainerCellUpdate(box.id, "admRepair", Number(e.target.value))}
                      className="w-full text-xs px-2 py-1.5 border border-slate-205 focus:border-blue-500 rounded-lg font-mono bg-white"
                    />
                  </div>

                  {/* PPN Repair */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">PPN Pajak Perbaikan (Rp)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Contoh: 16500"
                      value={box.ppnRepair || ""}
                      onChange={(e) => handleContainerCellUpdate(box.id, "ppnRepair", Number(e.target.value))}
                      className="w-full text-xs px-2 py-1.5 border border-slate-205 focus:border-blue-500 rounded-lg font-mono bg-white"
                    />
                  </div>

                  {/* Auto Total Invoice Box preview */}
                  <div className="space-y-1 col-span-1 sm:col-span-2 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Subtotal Invoice Box Kami</label>
                    <div className="p-2 py-1.5 bg-slate-100 rounded-lg text-slate-800 text-xs font-bold font-mono border">
                      {formatRupiah(box.totalInvoice || 0)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Grand accumulative summary footer */}
          <div className="p-4 bg-slate-50 border rounded-xl flex justify-between items-center flex-wrap gap-4">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-slate-500">Estimasi Total Invoice Gabungan</span>
              <p className="text-sm font-semibold text-slate-500">Pagu klaim awal perbaikan kontainer</p>
            </div>
            <div className="text-base font-extrabold font-mono text-slate-900 bg-white px-4 py-2 rounded-lg border border-slate-200">
              {formatRupiah(totalBiayaRepairAll)}
            </div>
          </div>
        </div>

        {/* SUBMIT BUTTON ACTIONS */}
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 bg-slate-100 border text-slate-600 hover:bg-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                <span>Mendaftarkan ke Cloud...</span>
              </>
            ) : (
              <>
                <Check className="w-4.5 h-4.5" />
                <span>{editingCase ? "Simpan Perubahan Berkas" : "Simpan Berkas Kasus"}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
