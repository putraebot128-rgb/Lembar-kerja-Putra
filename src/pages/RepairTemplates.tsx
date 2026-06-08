/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { RepairTemplate, RepairTemplateType } from "../types/repair";
import {
  FileText,
  Save,
  RotateCcw,
  AlertCircle,
  Hash,
  Mail,
  FileSignature,
  Sliders,
} from "lucide-react";

interface RepairTemplatesProps {
  templates: RepairTemplate[];
  loading: boolean;
  onSaveTemplate: (templateId: string, konten: string) => Promise<void>;
  onResetTemplate: (templateId: string, type: RepairTemplateType) => Promise<string>;
  onShowToast: (msg: string, type: "success" | "error" | "info") => void;
}

const RepairTemplates: React.FC<RepairTemplatesProps> = ({
  templates,
  loading,
  onSaveTemplate,
  onResetTemplate,
  onShowToast,
}) => {
  const [activeType, setActiveType] = useState<RepairTemplateType>("email_waive");
  const [editorContent, setEditorContent] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);

  // Find the currently active template object
  const activeTemplate = templates.find((t) => t.type === activeType);

  // Sync editor content when the active template changes
  useEffect(() => {
    if (activeTemplate) {
      setEditorContent(activeTemplate.konten);
    } else {
      setEditorContent("");
    }
  }, [activeType, activeTemplate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400 font-semibold">Mengambil konfigurasi template...</p>
      </div>
    );
  }

  // Handle saving the current editor draft
  const handleSave = async () => {
    if (!activeTemplate) return;
    setSaving(true);
    try {
      await onSaveTemplate(activeTemplate.id, editorContent);
      onShowToast("Template berhasil disimpan ke server cloud!", "success");
    } catch (err: any) {
      onShowToast(`Gagal menyimpan template: ${err.message || "Terdapat error"}`, "error");
    } finally {
      setSaving(false);
    }
  };

  // Handle reverting back to default system copies
  const handleReset = async () => {
    if (!activeTemplate) return;
    if (
      !window.confirm(
        "Apakah Anda yakin ingin memulihkan template ini kembali ke versi setelan pabrik default? Kustomisasi Anda saat ini akan dihapus."
      )
    ) {
      return;
    }

    try {
      const restoredText = await onResetTemplate(activeTemplate.id, activeTemplate.type);
      setEditorContent(restoredText);
      onShowToast("Template dikembalikan ke setelan pabrik default", "info");
    } catch (err: any) {
      onShowToast("Gagal memulihkan template default", "error");
    }
  };

  // Placeholders variables helper items
  const variables = [
    { token: "{{NOMOR_KONTAINER}}", desc: "No. Kontainer case (jika jamak, digabung koma)" },
    { token: "{{NAMA_CUSTOMER}}", desc: "Nama WP / Customer" },
    { token: "{{PELAYARAN}}", desc: "Nama Perusahaan Pelayaran" },
    { token: "{{NOMOR_BL}}", desc: "No. Bill of Lading" },
    { token: "{{NOMOR_BOOKING}}", desc: "No. Booking pelayaran" },
    { token: "{{NOMOR_INVOICE}}", desc: "No. Invoice biaya perbaikan" },
    { token: "{{TANGGAL_INVOICE}}", desc: "Tanggal terbit invoice awal" },
    { token: "{{NOMINAL_INVOICE}}", desc: "Nilai invoice (Rp) awal" },
    { token: "{{NOMINAL_DISETUJUI}}", desc: "Besaran nominal yang disetujui waiving" },
    { token: "{{NOMINAL_REFUND}}", desc: "Sisa klaim refund atau tagihan" },
    { token: "{{TANGGAL_HARI_INI}}", desc: "Tanggal pengurusan hari ini" },
    { token: "{{NAMA_PENANDATANGAN}}", desc: "Nama penanggung jawab cetak" },
    { token: "{{JABATAN_PENANDATANGAN}}", desc: "Jabatan penanggung jawab cetak" },
  ];

  return (
    <div id="repair-templates-management-view" className="space-y-6">
      {/* HEADER PAGE */}
      <div>
        <h1 className="text-xl font-bold font-sans text-slate-900 tracking-tight flex items-center gap-2">
          ⚙️ Setelan & Editor Redaksi Template
        </h1>
        <p className="text-xs text-slate-500">Kustomisasi token, format balasan, dan draf draf andalan Anda sebelum dikompilasi.</p>
      </div>

      {/* DUAL WORKSPACE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* COLUMN 1: SELECTOR TABS BAR */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">Jenis Dokumen</p>
          
          <button
            onClick={() => setActiveType("email_waive")}
            className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeType === "email_waive"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>Email Waive (Awal)</span>
          </button>

          <button
            onClick={() => setActiveType("suratkuasa_waive")}
            className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeType === "suratkuasa_waive"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Surat Kuasa Waive</span>
          </button>

          <button
            onClick={() => setActiveType("email_refund")}
            className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeType === "email_refund"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>Email Refund Depo</span>
          </button>

          <button
            onClick={() => setActiveType("suratkuasa_refund")}
            className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeType === "suratkuasa_refund"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <FileSignature className="w-4 h-4 shrink-0" />
            <span>Surat Kuasa Refund</span>
          </button>
        </div>

        {/* COLUMNS 2 & 3: MAIN EDITOR TEXTAREA */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-50 pb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-blue-500" />
                Lembar Penyuntingan (Editor)
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Edit bebas teks cetakan di bawah ini.</p>
            </div>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:text-slate-850 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition-all active:scale-95"
                title="Kembalikan Pabrik"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Pabrikan</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[10px] font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg cursor-pointer shadow-xs transition-all active:scale-95"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Menyimpan..." : "Simpan"}</span>
              </button>
            </div>
          </div>

          <textarea
            value={editorContent}
            onChange={(e) => setEditorContent(e.target.value)}
            className="w-full h-110 font-mono text-[11px] leading-relaxed p-4 bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
            placeholder="Ketikkan kerangka naskah dokumen disini..."
          />

          <div className="p-3.5 bg-amber-50/40 border border-amber-100 rounded-xl flex items-start gap-2.5 text-[10.5px] leading-relaxed text-slate-600">
            <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <p>
              Pastikan Anda mempertahankan susunan kode token interpolasi seperti <strong>{"{{NOMOR_BL}}"}</strong> atau <strong>{"{{NAMA_CUSTOMER}}"}</strong> di dalam teks template agar program dapat menggantinya secara otomatis.
            </p>
          </div>
        </div>

        {/* COLUMN 4: VARIABLE INSTRUCTION GUIDE */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-50 pb-2">
            <Hash className="w-4 h-4 text-slate-500" />
            Daftar Token Variabel
          </h3>
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Gunakan token-token di bawah ini untuk menginterpolasi data properti kasus terpaut secara dinamis saat berkas dibuat:
          </p>

          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {variables.map((v) => (
              <div
                key={v.token}
                className="group border-b border-slate-50 pb-2 flex flex-col gap-0.5 cursor-pointer"
                onClick={() => {
                  setEditorContent((prev) => prev + " " + v.token);
                  onShowToast(`Variabel ${v.token} berhasil disisipkan di akhir kursor!`, "info");
                }}
                title="Klik untuk menyisipkan variabel"
              >
                <code className="text-[10.5px] font-extrabold text-blue-600 font-mono group-hover:underline">
                  {v.token}
                </code>
                <span className="text-[9.5px] font-medium text-slate-400 leading-tight">
                  {v.desc}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default RepairTemplates;
