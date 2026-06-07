/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Task, TaskChecklistItem } from "../types";
import { Check, ClipboardList, Database, FileText, Plus, Trash2, Save, X } from "lucide-react";

interface WorksheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  onSaveWorksheet: (taskId: string, worksheetData: Task["worksheet"], status?: "selesai" | "proses") => void;
}

export default function WorksheetModal({
  isOpen,
  onClose,
  task,
  onSaveWorksheet,
}: WorksheetModalProps) {
  const [activeTab, setActiveTab] = useState<"checklist" | "form" | "catatan">("checklist");

  // Worksheet individual states
  const [checklist, setChecklist] = useState<TaskChecklistItem[]>([]);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [catatan, setCatatan] = useState("");
  const [newChecklistItem, setNewChecklistItem] = useState("");

  useEffect(() => {
    if (task && isOpen) {
      setChecklist(task.worksheet.checklist || []);
      setFormData(task.worksheet.formData || {});
      setCatatan(task.worksheet.catatan || "");
      setNewChecklistItem("");
      setActiveTab("checklist");
    }
  }, [task, isOpen]);

  if (!task || !isOpen) return null;

  // Calculators & togglers references
  const total = checklist.length;
  const completed = checklist.filter((item) => item.done).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const handleToggleChecklist = (id: string) => {
    const updated = checklist.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    setChecklist(updated);
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistItem.trim()) return;

    const newItem: TaskChecklistItem = {
      id: `chk-custom-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      label: newChecklistItem.trim(),
      done: false,
    };

    setChecklist([...checklist, newItem]);
    setNewChecklistItem("");
  };

  const handleRemoveChecklistItem = (id: string) => {
    setChecklist(checklist.filter((item) => item.id !== id));
  };

  const handleFormChange = (key: string, value: string) => {
    setFormData({
      ...formData,
      [key]: value,
    });
  };

  const handleSaveAll = (shouldComplete = false) => {
    const updatedWorksheet = {
      checklist,
      formData,
      catatan,
      catatanUpdatedAt: Date.now(),
    };
    onSaveWorksheet(task.id, updatedWorksheet, shouldComplete ? "selesai" : undefined);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full shadow-2xl overflow-hidden relative animate-in fade-in-50 zoom-in-95 duration-200">
        
        {/* Banner header title */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-150">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] font-extrabold uppercase bg-blue-50 text-blue-800 border border-blue-150 px-2 py-0.5 rounded">
                Lembar Kerja Pajak (Worksheet)
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1 leading-tight">{task.title}</h3>
              <p className="text-[11px] text-slate-550">Batas Waktu DJP: <strong className="text-slate-700">{task.deadlineDJP || "Adhoc"}</strong> • Batas Internal: <strong className="text-slate-700">{task.deadlineInternal || "Adhoc"}</strong></p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 hover:bg-slate-150 p-1 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Interactive Navigation Tabs */}
          <div className="flex gap-2.5 mt-4">
            <button
              onClick={() => setActiveTab("checklist")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold uppercase rounded-lg border transition-all ${
                activeTab === "checklist"
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-650 hover:bg-slate-50"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>1. Checklist Pajak ({completed}/{total})</span>
            </button>

            <button
              onClick={() => setActiveTab("form")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold uppercase rounded-lg border transition-all ${
                activeTab === "form"
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-650 hover:bg-slate-50"
              }`}
            >
              <Database className="w-4 h-4" />
              <span>2. Form e-SPT</span>
            </button>

            <button
              onClick={() => setActiveTab("catatan")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold uppercase rounded-lg border transition-all ${
                activeTab === "catatan"
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-650 hover:bg-slate-50"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>3. Catatan Ringkas</span>
            </button>
          </div>
        </div>

        {/* Modal content body based on selected nav tabs */}
        <div className="p-6 h-[400px] overflow-y-auto bg-slate-50/20">
          
          {/* TAB 1: Checklist Section with progress bar & add controller */}
          {activeTab === "checklist" && (
            <div className="space-y-4">
              {/* Progress Bar indic */}
              <div className="bg-white p-4 rounded-xl border border-slate-150 shadow-xs space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-slate-500 uppercase">
                  <span>Progres Kerja</span>
                  <span className="font-mono text-blue-700">{pct}% Selesai</span>
                </div>
                <div className="h-2 w-full bg-slate-150 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {/* Checklist list map */}
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center p-3.5 bg-white border border-slate-150 hover:border-slate-200 rounded-xl transition-all"
                  >
                    <label className="flex items-center gap-3 cursor-pointer select-none flex-1 min-w-0 pr-2">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => handleToggleChecklist(item.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4 shrink-0"
                      />
                      <span className={`text-xs font-medium truncate ${item.done ? "line-through text-slate-400" : "text-slate-800"}`}>
                        {item.label}
                      </span>
                    </label>
                    <button
                      onClick={() => handleRemoveChecklistItem(item.id)}
                      className="p-1 hover:bg-rose-50 text-slate-400 hover:text-red-600 rounded transition-colors shrink-0"
                      title="Hapus checklist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add custom checklist item form */}
              <form onSubmit={handleAddChecklistItem} className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Tambah langkah audit/setor khusus..."
                  value={newChecklistItem}
                  onChange={(e) => setNewChecklistItem(e.target.value)}
                  className="flex-1 text-xs font-medium px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: Dynamic Form Fields based on Tax category */}
          {activeTab === "form" && (
            <div className="space-y-4">
              <div className="bg-blue-50/50 p-4 border border-blue-100 rounded-xl">
                <p className="text-[11px] text-blue-800 font-medium leading-relaxed">
                  Isi data deklarasi e-SPT berikut. Data ini tersimpan dengan aman untuk kepentingan pelaporan Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Dynamically checking Category for specific fields */}
                {task.category === "PPH_21" && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jumlah Karyawan Terlapor</label>
                      <input
                        type="number"
                        placeholder="e.g. 15"
                        value={formData.jumlahKaryawan || ""}
                        onChange={(e) => handleFormChange("jumlahKaryawan", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Total Bruto Gaji (IDR)</label>
                      <input
                        type="text"
                        placeholder="e.g. 75,000,000"
                        value={formData.totalGajiBruto || ""}
                        onChange={(e) => handleFormChange("totalGajiBruto", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Total PPh 21 Terutang (IDR)</label>
                      <input
                        type="text"
                        placeholder="e.g. 1,450,000"
                        value={formData.pphTerutang || ""}
                        onChange={(e) => handleFormChange("pphTerutang", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </>
                )}

                {task.category === "PPN" && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Total DPP Keluaran (PPN FP)</label>
                      <input
                        type="text"
                        placeholder="e.g. 300,000,000"
                        value={formData.dppKeluaran || ""}
                        onChange={(e) => handleFormChange("dppKeluaran", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Total DPP Masukan (PPN BM)</label>
                      <input
                        type="text"
                        placeholder="e.g. 180,000,000"
                        value={formData.dppMasukan || ""}
                        onChange={(e) => handleFormChange("dppMasukan", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">PPN Kurang / Lebih Bayar (IDR)</label>
                      <input
                        type="text"
                        placeholder="e.g. KB 13,200,000"
                        value={formData.ppnKbLb || ""}
                        onChange={(e) => handleFormChange("ppnKbLb", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </>
                )}

                {task.category === "PPH_23_26" && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Subkontraktor / Terpotong</label>
                      <input
                        type="text"
                        placeholder="e.g. CV Prima Solusi"
                        value={formData.namaTerpotong || ""}
                        onChange={(e) => handleFormChange("namaTerpotong", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nilai Bruto Jasa (IDR)</label>
                      <input
                        type="text"
                        placeholder="e.g. 50,000,000"
                        value={formData.brutoJasa || ""}
                        onChange={(e) => handleFormChange("brutoJasa", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">PPh 23 Dipotong (2%)</label>
                      <input
                        type="text"
                        placeholder="e.g. 1,000,000"
                        value={formData.pphDipotong || ""}
                        onChange={(e) => handleFormChange("pphDipotong", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </>
                )}

                {task.category === "PPH_UMKM" && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Total Omset Omset Bruto Bulan Ini</label>
                      <input
                        type="text"
                        placeholder="e.g. 45,000,000"
                        value={formData.omsetBruto || ""}
                        onChange={(e) => {
                          const omsetNum = parseFloat(e.target.value.replace(/[^0-9.]/g, "")) || 0;
                          const pphCalc = (omsetNum * 0.005).toLocaleString("id-ID");
                          setFormData({
                            ...formData,
                            omsetBruto: e.target.value,
                            pphFinalUmkm: pphCalc,
                          });
                        }}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">PPh Final UMKM Terutang (0.5%)</label>
                      <input
                        type="text"
                        placeholder="Otomatis dihitung"
                        value={formData.pphFinalUmkm || ""}
                        onChange={(e) => handleFormChange("pphFinalUmkm", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </>
                )}

                {/* Generic placeholders fallback for rest categories */}
                {["PPH_BADAN", "CEK_INVOICE", "LAP_KEUANGAN", "REKONSILIASI", "AUDIT_SUPPORT", "LAINNYA"].includes(task.category) && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nominal Transaksi Diselidiki (IDR)</label>
                      <input
                        type="text"
                        placeholder="e.g. 240,000,000"
                        value={formData.nominalUmum || ""}
                        onChange={(e) => handleFormChange("nominalUmum", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Arsip No Dokumen Pendukung</label>
                      <input
                        type="text"
                        placeholder="e.g. INV/2026/0541"
                        value={formData.noDokumen || ""}
                        onChange={(e) => handleFormChange("noDokumen", e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </>
                )}

                {/* Always show billing/settle NTPN inputs */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kode NTPN dari Bank Resi</label>
                  <input
                    type="text"
                    placeholder="e.g. 0514X9A1F8S5H3D"
                    value={formData.ntpnCode || ""}
                    onChange={(e) => handleFormChange("ntpnCode", e.target.value)}
                    className="w-full text-xs font-mono px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tanggal Bayar Setor SSP</label>
                  <input
                    type="date"
                    value={formData.tanggalSettle || ""}
                    onChange={(e) => handleFormChange("tanggalSettle", e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Catatan text logs and timing modifications */}
          {activeTab === "catatan" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Catatan Bebas Evaluasi & Diskusi</label>
                <textarea
                  rows={8}
                  placeholder="Ketik detail investigasi selisih rekonsiliasi, catatan audit khusus atasan di sini..."
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full text-xs font-medium p-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-850 shadow-inner"
                />
              </div>

              {task.worksheet.catatanUpdatedAt && (
                <div className="text-[10px] text-slate-400 italic text-right">
                  Terakhir diperbaiki: {new Date(task.worksheet.catatanUpdatedAt).toLocaleString("id-ID")}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal custom action button footers */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-250 bg-white text-slate-750 text-xs font-bold uppercase rounded-xl hover:bg-slate-100 transition-all cursor-pointer"
          >
            Tutup
          </button>

          <div className="flex items-center gap-2.5">
            {/* Safe Draft save trigger */}
            <button
              onClick={() => {
                handleSaveAll(false);
                onClose();
              }}
              className="px-4 py-2 border border-blue-250 bg-blue-50 text-blue-800 text-xs font-bold uppercase rounded-xl hover:bg-blue-100 transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Draf Simpan</span>
            </button>

            {/* Complete Settle trigger status shortcut */}
            <button
              onClick={() => {
                handleSaveAll(true);
                onClose();
              }}
              className="px-5 py-2.5 bg-success text-white text-xs font-bold uppercase rounded-xl transition-all shadow-md shadow-emerald-500/10 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Selesai Lapor & Setor!</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
