/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Task, Entity, CATEGORIES, TaskStatus } from "../types";
import { getDeadlineStatus } from "../utils/storage";
import { MoveRight, AlertCircle, HelpCircle, Laptop, CalendarDays } from "lucide-react";

interface KanbanViewProps {
  tasks: Task[];
  entities: Entity[];
  onUpdateTaskStatus: (taskId: string, newStatus: TaskStatus) => void;
  onOpenWorksheet: (task: Task) => void;
}

export default function KanbanView({
  tasks,
  entities,
  onUpdateTaskStatus,
  onOpenWorksheet,
}: KanbanViewProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const columns: { id: TaskStatus; label: string; color: string; border: string; bg: string }[] = [
    {
      id: "belum",
      label: "Belum Dikerjakan",
      color: "text-slate-700 bg-slate-100",
      border: "border-slate-200",
      bg: "bg-slate-50/50",
    },
    {
      id: "proses",
      label: "Sedang Proses",
      color: "text-blue-700 bg-blue-50 border-blue-100",
      border: "border-blue-200",
      bg: "bg-blue-50/10",
    },
    {
      id: "selesai",
      label: "Selesai Lapor & Setor",
      color: "text-emerald-700 bg-[#e8fbf1] border-emerald-100",
      border: "border-emerald-250",
      bg: "bg-[#e8fbf1]/5",
    },
    {
      id: "terlambat",
      label: "Terlambat DJP/Internal",
      color: "text-red-700 bg-rose-50 border-rose-100",
      border: "border-red-200",
      bg: "bg-rose-50/10 animate-pulse-subtle",
    },
  ];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    setDraggedTaskId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    if (taskId) {
      onUpdateTaskStatus(taskId, status);
    }
    setDraggedTaskId(null);
  };

  return (
    <div className="space-y-6">
      {/* Upper informational bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Kanban Papan Kontrol Pajak</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Geser dan letakkan (Drag-and-Drop) kartu tugas ke kolom lain untuk memperbarui status secara otomatis
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-800 text-[11px] font-bold uppercase rounded-lg border border-blue-100">
          <HelpCircle className="w-4 h-4" />
          <span>Fungsi Geser Aktif</span>
        </div>
      </div>

      {/* Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);

          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`bg-white rounded-2xl border ${col.border} shadow-sm overflow-hidden flex flex-col max-h-[700px] hover:shadow-md transition-all`}
            >
              {/* Header column title */}
              <div className="px-4 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full border ${col.color}`}>
                  {col.label}
                </span>
                <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-mono">
                  {colTasks.length}
                </span>
              </div>

              {/* Column list items container */}
              <div className={`p-3 space-y-3 overflow-y-auto min-h-[450px] ${col.bg}`}>
                {colTasks.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 rounded-xl bg-white select-none">
                    <Laptop className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-[11px] font-medium text-slate-400">Kolom kosong</p>
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const entity = entities.find((e) => e.id === task.entityId);
                    const dl = task.deadlineInternal || task.deadlineDJP;
                    const statusDetails = getDeadlineStatus(dl);
                    const isOverdue = statusDetails.days < 0;

                    // Progress Checklist
                    const totalChecklist = task.worksheet.checklist?.length || 0;
                    const completedChecklist = task.worksheet.checklist?.filter((c) => c.done).length || 0;
                    const pct = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onClick={() => onOpenWorksheet(task)}
                        className="bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-md cursor-grab active:cursor-grabbing transition-all space-y-3 relative group"
                      >
                        {/* Task Card Tag banner */}
                        <div className="flex justify-between items-start gap-2">
                          <span className={`text-[8.5px] font-bold uppercase px-1.5 py-0.5 rounded border block max-w-full truncate ${CATEGORIES[task.category]?.color || ""}`}>
                            {CATEGORIES[task.category]?.label || task.category}
                          </span>
                          <span className="text-[8px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold font-mono">
                            {task.periodeLabel.split(" ")[0]}
                          </span>
                        </div>

                        {/* Title text */}
                        <div>
                          <h4 className="text-xs font-bold text-slate-950 font-sans tracking-tight group-hover:text-blue-700 leading-snug">
                            {task.title}
                          </h4>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            WP: {entity?.name || "Klien Umum"}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        {totalChecklist > 0 && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[8px] font-bold text-slate-400">
                              <span>Checklist</span>
                              <span>{completedChecklist}/{totalChecklist}</span>
                            </div>
                            <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        )}

                        {/* Deadline status chip */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-1 text-slate-500">
                            <CalendarDays className="w-3 w-3 text-slate-400" />
                            <span className="text-[9px] font-medium text-slate-500">
                              {task.deadlineInternal ? new Date(task.deadlineInternal).toLocaleDateString("id-ID", { day: 'numeric', month: 'short' }) : "No Limit"}
                            </span>
                          </div>
                          
                          <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded border leading-none ${isOverdue ? "bg-rose-50 border-rose-100 text-red-600 animate-pulse text-[8px]" : "bg-slate-50 text-slate-600 border-slate-150"}`}>
                            {statusDetails.label}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
