/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Task, Entity, CATEGORIES, CategoryKey, TaskPriority, PeriodType, CHECKLIST_TEMPLATES } from "../types";
import { calculateDefaultDjpDeadline } from "../utils/storage";

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt"> & { id?: string }) => void;
  editingTask: Task | null;
  entities: Entity[];
}

export default function TaskFormModal({
  isOpen,
  onClose,
  onSave,
  editingTask,
  entities,
}: TaskFormModalProps) {
  const [title, setTitle] = useState("");
  const [entityId, setEntityId] = useState("");
  const [category, setCategory] = useState<CategoryKey>("PPH_21");
  const [periodType, setPeriodType] = useState<PeriodType>("bulanan");
  const [periodeLabel, setPeriodeLabel] = useState("");
  const [deadlineDJP, setDeadlineDJP] = useState("");
  const [deadlineInternal, setDeadlineInternal] = useState("");
  const [prioritas, setPrioritas] = useState<TaskPriority>("tinggi");
  const [status, setStatus] = useState<"belum" | "proses" | "selesai" | "terlambat">("belum");
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState("");

  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(6); // Juni

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  // Set default values or editing task values
  useEffect(() => {
    if (isOpen) {
      if (editingTask) {
        setTitle(editingTask.title);
        setEntityId(editingTask.entityId);
        setCategory(editingTask.category);
        setPeriodType(editingTask.periodType);
        setPeriodeLabel(editingTask.periodeLabel);
        setDeadlineDJP(editingTask.deadlineDJP || "");
        setDeadlineInternal(editingTask.deadlineInternal || "");
        setPrioritas(editingTask.prioritas);
        setStatus(editingTask.status);
        setIsRecurring(editingTask.isRecurring);
        setNotes(editingTask.notes);
        
        // Try parsing month/year from label
        const match = editingTask.periodeLabel.split(" ");
        if (match.length === 2) {
          const mIdx = monthNames.indexOf(match[0]);
          if (mIdx !== -1) setMonth(mIdx + 1);
          const yNum = parseInt(match[1]);
          if (!isNaN(yNum)) setYear(yNum);
        }
      } else {
        // Reset defaults
        setTitle("");
        setEntityId(entities[0]?.id || "");
        setCategory("PPH_21");
        setPeriodType("bulanan");
        setPeriodeLabel("Juni 2026");
        setDeadlineDJP("2026-06-10");
        setDeadlineInternal("2026-06-07");
        setPrioritas("tinggi");
        setStatus("belum");
        setIsRecurring(true);
        setNotes("");
        setMonth(6);
        setYear(2026);
      }
    }
  }, [isOpen, editingTask, entities]);

  // Adjust prefill DJP and Internal deadlines when month, year, or category changes
  useEffect(() => {
    if (isOpen && !editingTask) {
      const calculatedDjp = calculateDefaultDjpDeadline(category, year, month);
      if (calculatedDjp) {
        setDeadlineDJP(calculatedDjp);
        
        // Default internal is 3 days before DJP
        const dDate = new Date(calculatedDjp);
        dDate.setDate(dDate.getDate() - 3);
        setDeadlineInternal(dDate.toISOString().split("T")[0]);
      } else {
        // Fallbacks
        const pad = (n: number) => String(n).padStart(2, "0");
        setDeadlineDJP(`${year}-${pad(month)}-20`);
        setDeadlineInternal(`${year}-${pad(month)}-15`);
      }
      
      const label = `${monthNames[month - 1]} ${year}`;
      setPeriodeLabel(label);
      
      // Auto-prefill Title
      const entName = entities.find(e => e.id === entityId)?.name.split(" ")[0] || "WP";
      const catLabel = CATEGORIES[category]?.label.split(" ")[0] || "Lapor";
      setTitle(`${catLabel} ${entName} - ${label}`);
    }
  }, [category, year, month, entityId, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !entityId) return;

    // Create checklist template items from scratch if new task
    const checklistItems = editingTask
      ? editingTask.worksheet.checklist
      : (CHECKLIST_TEMPLATES[category]?.map((lbl, idx) => ({
          id: `checklist-item-${idx}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          label: lbl,
          done: false,
        })) || []);

    onSave({
      id: editingTask?.id,
      entityId,
      title,
      category,
      periodType,
      periodeLabel,
      deadlineDJP: deadlineDJP || null,
      deadlineInternal: deadlineInternal || null,
      status,
      isRecurring,
      recurringTemplate: false,
      prioritas,
      notes,
      worksheet: editingTask
        ? editingTask.worksheet
        : {
            checklist: checklistItems,
            formData: {},
            catatan: "",
          },
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden relative animate-in fade-in-50 zoom-in-95 duration-200">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">
            {editingTask ? "Ubah Tugas Perpajakan" : "Buat Tugas Perpajakan Baru"}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-150 p-1 rounded-lg transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Target Month & Year selection for pre-populate calculation */}
          {!editingTask && (
            <div className="grid grid-cols-2 gap-3.5 bg-blue-50/40 p-3.5 rounded-xl border border-blue-100">
              <div>
                <label className="block text-[10px] font-bold text-blue-700 uppercase mb-1">Target Bulan Periode *</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(parseInt(e.target.value))}
                  className="w-full text-xs font-semibold px-2 py-1.5 bg-white border border-blue-200 rounded-lg text-blue-900"
                >
                  {monthNames.map((n, i) => (
                    <option key={i} value={i + 1}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-blue-700 uppercase mb-1">Target Tahun Periode *</label>
                <select
                  value={year}
                  onChange={(e) => setYear(parseInt(e.target.value))}
                  className="w-full text-xs font-semibold px-2 py-1.5 bg-white border border-blue-200 rounded-lg text-blue-900"
                >
                  <option value={2025}>2025</option>
                  <option value={2026}>2026</option>
                  <option value={2027}>2027</option>
                </select>
              </div>
            </div>
          )}

          {/* WP Entity picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Pilih Wajib Pajak (Entitas) *</label>
            <select
              value={entityId}
              required
              onChange={(e) => setEntityId(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            >
              <option value="" disabled>--- Pilih WP PT/OP ---</option>
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  [{e.type}] {e.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tax Category Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Kategori DJP Pajak *</label>
            <select
              value={category}
              required
              onChange={(e) => setCategory(e.target.value as CategoryKey)}
              className="w-full text-xs font-medium px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            >
              {Object.entries(CATEGORIES).map(([key, val]) => (
                <option key={key} value={key}>
                  {val.label}
                </option>
              ))}
            </select>
          </div>

          {/* Title Text */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Judul Tugas Lengkap *</label>
            <input
              type="text"
              required
              placeholder="e.g. Lapor Pajak PPh 21 PT Maju"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 animate-in duration-100"
            />
          </div>

          {/* Period type and customized label */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Frekuensi / Jenis</label>
              <select
                value={periodType}
                onChange={(e) => setPeriodType(e.target.value as PeriodType)}
                className="w-full text-xs font-medium px-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              >
                <option value="harian">Harian</option>
                <option value="mingguan">Mingguan</option>
                <option value="bulanan">Bulanan</option>
                <option value="tahunan">Tahunan</option>
                <option value="adhoc">Ad-hoc</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Label Periode Pajak</label>
              <input
                type="text"
                placeholder="e.g. Januari 2026"
                value={periodeLabel}
                onChange={(e) => setPeriodeLabel(e.target.value)}
                className="w-full text-xs font-medium px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Double datepickers for deadlines */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batas DJP (Pemerintah)</label>
              <input
                type="date"
                value={deadlineDJP}
                onChange={(e) => setDeadlineDJP(e.target.value)}
                className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batas Kantor (Internal)</label>
              <input
                type="date"
                value={deadlineInternal}
                onChange={(e) => setDeadlineInternal(e.target.value)}
                className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {/* Priority selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tingkat Urgensi</label>
              <select
                value={prioritas}
                onChange={(e) => setPrioritas(e.target.value as TaskPriority)}
                className="w-full text-xs font-medium px-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              >
                <option value="tinggi">🔴 Tinggi (Prioritas Utama)</option>
                <option value="sedang">🟡 Sedang</option>
                <option value="rendah">🟢 Rendah (Sekunder)</option>
              </select>
            </div>

            {/* Status selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status Progres *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full text-xs font-medium px-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              >
                <option value="belum">Belum Dikerjakan</option>
                <option value="proses">Sedang Proses</option>
                <option value="selesai">Selesai Lapor</option>
                <option value="terlambat">Terlambat!</option>
              </select>
            </div>
          </div>

          {/* Recurring task checkbox toggle */}
          <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <div>
                <span className="text-xs font-bold text-slate-800 block">Jadikan Tugas Recurring</span>
                <span className="text-[10px] text-slate-500 block">
                  Sistem otomatis mereplika tugas setara disetiap pergantian bulan berjalan
                </span>
              </div>
            </label>
          </div>

          {/* Note text areas */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Catatan Tambahan / Keterangan</label>
            <textarea
              rows={2}
              placeholder="Sebutkan hal-hal krusial atau petunjuk khusus lapor..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 hover:border-slate-350 bg-white text-slate-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
            >
              {editingTask ? "Simpan Perbaikan" : "Buat Tugas"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
