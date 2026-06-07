/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Task, Entity, CATEGORIES, CategoryKey, TaskStatus, PeriodType } from "../types";
import { getDeadlineStatus } from "../utils/storage";
import { Search, Plus, Trash2, Edit2, BookOpen, ExternalLink, Filter } from "lucide-react";

interface TasksViewProps {
  tasks: Task[];
  entities: Entity[];
  onOpenWorksheet: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onAddTask: () => void;
  selectedEntityIdFilter?: string;
  onClearEntityIdFilter?: () => void;
}

export default function TasksView({
  tasks,
  entities,
  onOpenWorksheet,
  onEditTask,
  onDeleteTask,
  onAddTask,
  selectedEntityIdFilter,
  onClearEntityIdFilter,
}: TasksViewProps) {
  // Filters state
  const [search, setSearch] = useState("");
  const [filterEntity, setFilterEntity] = useState(selectedEntityIdFilter || "ALL");
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [filterPeriod, setFilterPeriod] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"deadline" | "prioritas" | "title">("deadline");

  React.useEffect(() => {
    if (selectedEntityIdFilter) {
      setFilterEntity(selectedEntityIdFilter);
    }
  }, [selectedEntityIdFilter]);

  const handleEntityChange = (id: string) => {
    setFilterEntity(id);
    if (id === "ALL" && onClearEntityIdFilter) {
      onClearEntityIdFilter();
    }
  };

  const getPriorityWeight = (priority: string) => {
    switch (priority) {
      case "tinggi":
        return 3;
      case "sedang":
        return 2;
      case "rendah":
        return 1;
      default:
        return 0;
    }
  };

  const filteredTasks = tasks
    .filter((task) => {
      const entity = entities.find((e) => e.id === task.entityId);
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        task.periodeLabel.toLowerCase().includes(search.toLowerCase()) ||
        (entity?.name || "").toLowerCase().includes(search.toLowerCase());

      const matchesEntity = filterEntity === "ALL" || task.entityId === filterEntity;
      const matchesCategory = filterCategory === "ALL" || task.category === filterCategory;
      const matchesStatus = filterStatus === "ALL" || task.status === filterStatus;
      const matchesPeriod = filterPeriod === "ALL" || task.periodType === filterPeriod;

      return matchesSearch && matchesEntity && matchesCategory && matchesStatus && matchesPeriod;
    })
    .sort((a, b) => {
      if (sortBy === "deadline") {
        const dlA = a.deadlineInternal || a.deadlineDJP || "9999-12-31";
        const dlB = b.deadlineInternal || b.deadlineDJP || "9999-12-31";
        return dlA.localeCompare(dlB);
      }
      if (sortBy === "prioritas") {
        return getPriorityWeight(b.prioritas) - getPriorityWeight(a.prioritas);
      }
      return a.title.localeCompare(b.title);
    });

  return (
    <div className="space-y-6">
      {/* Upper header action box */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Daftar Lengkap Tugas Perpajakan</h2>
          <p className="text-xs text-slate-500 mt-0.5">Pantau status, checklist progres kerja, dan input form e-SPT pajak</p>
        </div>
        <button
          onClick={onAddTask}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Tugas Baru</span>
        </button>
      </div>

      {/* Advanced Filter Panel */}
      <div className="bg-white border border-slate-200/85 rounded-2xl shadow-xs p-5 space-y-4">
        <div className="flex gap-2 items-center text-slate-800 text-xs font-bold uppercase tracking-wider pb-3 border-b border-slate-100">
          <Filter className="w-4 h-4 text-blue-600" />
          <span>Pengaturan Filter & Penyortiran</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search bar */}
          <div className="col-span-1 sm:col-span-2 relative">
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cari Tugas</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari kata tugas, bulan periode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs font-medium pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-850"
              />
            </div>
          </div>

          {/* WP Entity Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Entitas / WP</label>
            <select
              value={filterEntity}
              onChange={(e) => handleEntityChange(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
            >
              <option value="ALL">Semua Wajib Pajak</option>
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  [{e.type}] {e.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort selection */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Urutan</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
            >
              <option value="deadline">Berdasarkan Deadline</option>
              <option value="prioritas">Berdasarkan Prioritas</option>
              <option value="title">Berdasarkan Judul</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {/* Category Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kategori Pajak</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
            >
              <option value="ALL">Semua Kategori</option>
              {Object.entries(CATEGORIES).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Status Progres</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
            >
              <option value="ALL">Semua Status</option>
              <option value="belum">Belum Dikerjakan</option>
              <option value="proses">Dalam Proses</option>
              <option value="selesai">Selesai Lapor</option>
              <option value="terlambat">Terlambat!</option>
            </select>
          </div>

          {/* Period type filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Periode Rutin</label>
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
            >
              <option value="ALL">Semua Frekuensi</option>
              <option value="harian">Harian</option>
              <option value="mingguan">Mingguan</option>
              <option value="bulanan">Bulanan</option>
              <option value="tahunan">Tahunan</option>
              <option value="adhoc">Ad-hoc</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Task List Table View */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/40">
          <span className="text-xs font-bold text-slate-700 uppercase">
            Hasil Pencarian: {filteredTasks.length} Tugas
          </span>
          {selectedEntityIdFilter && (
            <button
              onClick={onClearEntityIdFilter}
              className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 border border-blue-100 rounded-md uppercase hover:bg-blue-100"
            >
              Reset Filter Entitas
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest pl-6">Detail Tugas Perpajakan</th>
                <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Wajib Pajak (Hukum)</th>
                <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Deadline (Batas Pajak)</th>
                <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Rincian Checklist</th>
                <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest pr-6 text-right">Kelola Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm">
                    🔍 Tidak ada tugas perpajakan yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const entity = entities.find((e) => e.id === task.entityId);
                  const dl = task.deadlineInternal || task.deadlineDJP;
                  const statusDetails = getDeadlineStatus(dl);
                  
                  // Checklist completion percentage calculation
                  const totalChecklist = task.worksheet.checklist?.length || 0;
                  const completedChecklist = task.worksheet.checklist?.filter((c) => c.done).length || 0;
                  const percent = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;

                  return (
                    <tr key={task.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Name and Categories badge */}
                      <td className="px-6 py-4.5 min-w-[220px]">
                        <div className="space-y-1.5">
                          <div className="flex gap-1.5 items-center flex-wrap">
                            <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${CATEGORIES[task.category]?.color || ""}`}>
                              {CATEGORIES[task.category]?.label || task.category}
                            </span>
                            <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase">
                              {task.periodType}
                            </span>
                            {task.isRecurring && (
                              <span className="text-[9px] bg-indigo-50 border border-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded font-extrabold uppercase" title="Autorecurring Bulanan">
                                Auto
                              </span>
                            )}
                          </div>
                          <p onClick={() => onOpenWorksheet(task)} className="text-sm font-bold text-slate-900 tracking-tight hover:text-blue-600 hover:underline cursor-pointer">
                            {task.title}
                          </p>
                          <div className="text-[11px] text-slate-400">
                            Periode: <strong className="text-slate-600 font-semibold">{task.periodeLabel}</strong>
                          </div>
                        </div>
                      </td>

                      {/* Entity Name WP details */}
                      <td className="px-6 py-4.5">
                        <span className="text-sm font-bold text-slate-800 block">
                          {entity?.name || "Klien Terhapus"}
                        </span>
                        <span className="text-xs text-slate-500 mt-0.5 block">
                          NPWP: <span className="font-mono">{entity?.npwp || "-"}</span>
                        </span>
                      </td>

                      {/* Internal and DJP Deadlines */}
                      <td className="px-6 py-4.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-700">Internal:</span>
                            <span className={`text-xs font-semibold ${statusDetails.days < 0 ? "text-red-600 font-bold" : statusDetails.days <= 3 ? "text-amber-600 font-bold" : "text-slate-800"}`}>
                              {task.deadlineInternal ? new Date(task.deadlineInternal).toLocaleDateString("id-ID", { day: 'numeric', month: 'short' }) : "N/A"}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            DJP: {task.deadlineDJP ? new Date(task.deadlineDJP).toLocaleDateString("id-ID", { day: 'numeric', month: 'short' }) : "N/A"}
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold inline-block border mt-1 select-none ${
                            statusDetails.days < 0
                              ? "bg-rose-50 border-rose-100 text-red-600"
                              : statusDetails.days <= 3
                              ? "bg-amber-50 border-amber-100 text-amber-700"
                              : "bg-[#e8fbf1] border-emerald-100 text-emerald-700"
                          }`}>
                            {statusDetails.label}
                          </span>
                        </div>
                      </td>

                      {/* Checklist Progress and Form Data indication */}
                      <td className="px-6 py-4.5">
                        <div className="space-y-1.5 max-w-[140px]">
                          <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase">
                            <span>Checklist</span>
                            <span className="font-mono">{completedChecklist}/{totalChecklist} ({percent}%)</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${percent}%` }} />
                          </div>
                          {Object.keys(task.worksheet.formData || {}).length > 0 && (
                            <span className="inline-block text-[9px] font-bold tracking-tight text-blue-700 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded mt-1">
                              Form Pajak Terisi
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Row actions */}
                      <td className="px-6 py-4.5 text-right pr-6 min-w-[200px]">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Worksheet opener button */}
                          <button
                            onClick={() => onOpenWorksheet(task)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 hover:border-blue-300 text-blue-800 text-[11px] font-bold uppercase rounded-lg transition-all cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Lembar Kerja</span>
                          </button>

                          {/* Quick Edit icon */}
                          <button
                            onClick={() => onEditTask(task)}
                            className="p-1 px-2 text-slate-500 hover:text-blue-700 bg-slate-50 hover:bg-slate-150 rounded-lg border border-slate-150 transition-colors"
                            title="Edit Detail Tugas"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Hapus button */}
                          <button
                            onClick={() => {
                              if (confirm(`Hapus tugas "${task.title}"? Riwayat worksheet dan isian database di dalamnya akan musnah.`)) {
                                onDeleteTask(task.id);
                              }
                            }}
                            className="p-1 px-2 text-slate-400 hover:text-red-700 hover:bg-rose-50 rounded-lg border border-slate-150 transition-colors"
                            title="Hapus Tugas"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
