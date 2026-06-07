/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Entity, Task, CATEGORIES } from "../types";
import { getDeadlineStatus } from "../utils/storage";
import { Sparkles, Brain, AlertOctagon, ArrowRight, User, PlusCircle } from "lucide-react";

interface DashboardProps {
  entities: Entity[];
  tasks: Task[];
  onSelectEntityFilter: (entityId: string) => void;
  onOpenWorksheet: (task: Task) => void;
  onAddTask: () => void;
  aiAnalysis: string;
  isAnalyzing: boolean;
  onRunAiAnalysis: () => void;
}

export default function Dashboard({
  entities,
  tasks,
  onSelectEntityFilter,
  onOpenWorksheet,
  onAddTask,
  aiAnalysis,
  isAnalyzing,
  onRunAiAnalysis,
}: DashboardProps) {
  const activeTasks = tasks.filter((t) => t.status !== "selesai");
  const todayStr = new Date().toISOString().split("T")[0];

  // Stats calculation
  const totalActive = activeTasks.length;

  const todayDeadlines = activeTasks.filter((t) => {
    const dl = t.deadlineInternal || t.deadlineDJP;
    return dl === todayStr;
  }).length;

  const weekDeadlines = activeTasks.filter((t) => {
    const dl = t.deadlineInternal || t.deadlineDJP;
    if (!dl) return false;
    const diffTime = new Date(dl).getTime() - new Date(todayStr).getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
  }).length;

  const overdueCount = activeTasks.filter((t) => {
    const dl = t.deadlineInternal || t.deadlineDJP;
    return dl && dl < todayStr;
  }).length;

  // Alert Banner Tasks (deadline <= 7 days or overdue)
  const alertTasks = activeTasks
    .map((task) => {
      const dl = task.deadlineInternal || task.deadlineDJP;
      const statusDetails = getDeadlineStatus(dl);
      return { task, statusDetails };
    })
    .filter((item) => item.statusDetails.days <= 7)
    .sort((a, b) => a.statusDetails.days - b.statusDetails.days);

  // Quick Entity stats mapping
  const entityStats = entities.map((ent) => {
    const entTasks = activeTasks.filter((t) => t.entityId === ent.id);
    return {
      entity: ent,
      count: entTasks.length,
      hasOverdue: entTasks.some((t) => {
        const dl = t.deadlineInternal || t.deadlineDJP;
        return dl && dl < todayStr;
      }),
    };
  });

  return (
    <div className="space-y-6">
      {/* Welcome & Action header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Selamat Datang di TaxDesk</h2>
          <p className="text-sm text-slate-500 mt-1">
            Urus pelaporan pajak {entities.filter((e) => e.type === "PT").length} PT dan{" "}
            {entities.filter((e) => e.type === "OP").length} Orang Pribadi secara terorganisir.
          </p>
        </div>
        <button
          onClick={onAddTask}
          id="btn-add-task-dash"
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 font-semibold text-white text-sm rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-500/10 hover:shadow-lg cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Tambah Tugas Baru</span>
        </button>
      </div>

      {/* Summary Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-3">Tugas Aktif</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{totalActive}</span>
            <span className="text-xs text-slate-500 font-medium">belum selesai</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
          <p className="text-[11px] font-bold text-amber-600 uppercase tracking-widest leading-none mb-3">Jatuh Tempo Hari Ini</p>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold ${todayDeadlines > 0 ? "text-amber-600" : "text-slate-900"}`}>
              {todayDeadlines}
            </span>
            <span className="text-xs text-slate-500 font-medium">tugas</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-3">Tempo 7 Hari Ini</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{weekDeadlines}</span>
            <span className="text-xs text-slate-500 font-medium">tugas kritis</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-red-200 shadow-sm border-l-4 border-l-red-600 flex flex-col justify-between hover:shadow-md transition-all">
          <p className="text-[11px] font-bold text-red-600 uppercase tracking-widest leading-none mb-3">Terlambat</p>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold ${overdueCount > 0 ? "text-red-600" : "text-slate-900"}`}>
              {overdueCount}
            </span>
            <span className="text-xs text-slate-500 font-medium">tugas wajib</span>
          </div>
        </div>
      </div>

      {/* Main Layout Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Column Side */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Dynamic Warning / Alert Banner */}
          {alertTasks.length > 0 && (
            <div className="bg-white border border-rose-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-4 bg-rose-50/50 border-b border-rose-100 flex items-center gap-2.5">
                <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 animate-pulse" />
                <h3 className="font-bold text-sm text-red-800 font-sans">
                  Sinyal Peringatan Deadline (≤ 7 Hari / Terlambat)
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {alertTasks.slice(0, 4).map(({ task, statusDetails }) => {
                  const entity = entities.find((e) => e.id === task.entityId);
                  const isOverdue = statusDetails.days < 0;
                  const colorClass =
                    statusDetails.days < 0
                      ? "bg-rose-50 border-rose-200 text-red-700"
                      : statusDetails.days <= 3
                      ? "bg-amber-50 border-amber-200 text-amber-800"
                      : "bg-[#f0fdf4] border-emerald-100 text-emerald-800";

                  return (
                    <div
                      key={task.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${CATEGORIES[task.category]?.color || ""}`}>
                            {CATEGORIES[task.category]?.label || task.category}
                          </span>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-medium">
                            {task.periodeLabel}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-800 mt-1 truncate">{task.title}</h4>
                        <p className="text-xs text-slate-500">Wajib Pajak: {entity?.name || "Tersisih"}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${colorClass}`}>
                          {isOverdue ? `Terlambat ${Math.abs(statusDetails.days)} hari` : statusDetails.label}
                        </span>
                        <button
                          onClick={() => onOpenWorksheet(task)}
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors"
                          title="Buka Worksheet"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Core Table: Prioritas Tugas Wajib */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/40">
              <div>
                <h3 className="font-extrabold text-slate-800 font-sans">Tugas Prioritas Utama</h3>
                <p className="text-xs text-slate-500 mt-0.5">Selesaikan daftar tugas krusial dari PT dan OP di bawah</p>
              </div>
              <span className="text-xs text-blue-600 font-bold hover:underline cursor-pointer">
                Laporan Komplet ({tasks.length})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150">
                    <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Tugas & Kategori</th>
                    <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Wajib Pajak (Entitas)</th>
                    <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Batas Waktu (Deadline)</th>
                    <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Status / Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeTasks.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-10 text-center text-slate-400 text-sm">
                        🎉 Semua aman! Tidak ada tugas aktif yang mendesak.
                      </td>
                    </tr>
                  ) : (
                    activeTasks.slice(0, 5).map((task) => {
                      const entity = entities.find((e) => e.id === task.entityId);
                      const dl = task.deadlineInternal || task.deadlineDJP;
                      const statusDetails = getDeadlineStatus(dl);
                      
                      return (
                        <tr key={task.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border block w-max mb-1 ${CATEGORIES[task.category]?.color || ""}`}>
                              {CATEGORIES[task.category]?.label || task.category}
                            </span>
                            <span className="text-sm font-bold text-slate-800 tracking-tight block">
                              {task.title}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              Periode: {task.periodeLabel}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-semibold text-slate-700 block">
                              {entity?.name || "Klien Umum"}
                            </span>
                            <span className="text-xs text-slate-500">
                              NPWP: {entity?.npwp || "-"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`text-xs font-semibold block ${statusDetails.days < 0 ? "text-red-600 font-bold" : statusDetails.days <= 3 ? "text-amber-600 font-bold" : "text-slate-700"}`}>
                              Internal: {task.deadlineInternal ? new Date(task.deadlineInternal).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' }) : "-"}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              DJP: {task.deadlineDJP ? new Date(task.deadlineDJP).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' }) : "-"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded font-extrabold uppercase tracking-wider ${
                                task.status === "proses"
                                  ? "bg-blue-100 text-blue-700"
                                  : task.status === "terlambat"
                                  ? "bg-red-150 text-red-800 animate-pulse"
                                  : "bg-slate-100 text-slate-600"
                              }`}>
                                {task.status}
                              </span>
                              <button
                                onClick={() => onOpenWorksheet(task)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 uppercase rounded tracking-tight transition-all"
                              >
                                Lembar Kerja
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

        {/* Right Sidebar Column Side */}
        <div className="space-y-6">
          
          {/* AI Intelligence Workload Assessment */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-md">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-[#1a56db] text-sm leading-none">Analisis Beban Kerja AI</h3>
                <span className="text-[10px] text-slate-500">Gemini Pro 1.5 Flash Intel</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-white/70 backdrop-blur-sm rounded-xl border border-blue-100 text-xs text-slate-700 leading-relaxed max-h-[280px] overflow-y-auto">
                {aiAnalysis ? (
                  <div className="space-y-2 whitespace-pre-line font-sans prose-sm">
                    {aiAnalysis}
                  </div>
                ) : (
                  <div className="py-4 text-center text-slate-500">
                    <Brain className="w-8 h-8 text-blue-300 mx-auto mb-2 animate-bounce" />
                    <p className="font-medium text-slate-600">Butuh rekomendasi prioritas?</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Klik tombol di bawah untuk menganalisis data tugas aktif Anda.
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={onRunAiAnalysis}
                disabled={isAnalyzing || activeTasks.length === 0}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Menganalisis Beban...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mulai Analisis Beban Kerja</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Entities quick lookup card panel */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-4 shrink-0">
              <h3 className="font-extrabold text-slate-800 text-sm">Wajib Pajak ({entities.length})</h3>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold uppercase">
                2 PT • 7 OP
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 max-h-[290px] overflow-y-auto pr-1">
              {entityStats.map(({ entity, count, hasOverdue }) => {
                const isPT = entity.type === "PT";
                return (
                  <div
                    key={entity.id}
                    onClick={() => onSelectEntityFilter(entity.id)}
                    className="p-3 bg-slate-50 border border-slate-100 hover:border-blue-200 rounded-xl cursor-pointer hover:bg-blue-50/20 transition-all group flex flex-col justify-between h-[85px]"
                  >
                    <div>
                      <p className={`text-[9px] font-extrabold uppercase mb-0.5 ${isPT ? "text-blue-600" : "text-teal-600"}`}>
                        {entity.type}
                      </p>
                      <p className="text-xs font-bold text-slate-800 leading-tight group-hover:text-blue-700 truncate">
                        {entity.name.replace(/\(OP\)/gi, "").trim()}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-[10px] text-slate-500 font-medium">
                        {count} Tugas Aktif
                      </span>
                      {hasOverdue && (
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" title="Ada Terlambat!" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
        </div>

      </div>
    </div>
  );
}
