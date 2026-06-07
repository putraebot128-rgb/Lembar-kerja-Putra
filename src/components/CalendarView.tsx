/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Task, Entity, CATEGORIES } from "../types";
import { ChevronLeft, ChevronRight, Calendar, Sparkles } from "lucide-react";

interface CalendarViewProps {
  tasks: Task[];
  entities: Entity[];
  onOpenWorksheet: (task: Task) => void;
}

export default function CalendarView({ tasks, entities, onOpenWorksheet }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5, 1)); // June 2026 as per our standard mock timing

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-11

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // Days in month
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0-6 (Sun-Sat)
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Days array
  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);
  
  // Padding for starting day
  // Convert standard Sun=0 to Mon=0 or keep Sun=0. Let's make Sun=0 as standard.
  const emptyCells = Array.from({ length: firstDayOfMonth }, (_, i) => null);

  // Combine empty and days
  const calendarCells = [...emptyCells, ...daysArray];

  // Get tasks that have deadlines in the target month/year
  const getTasksForDay = (day: number) => {
    const padStr = (n: number) => String(n).padStart(2, "0");
    const testDateStr = `${currentYear}-${padStr(currentMonth + 1)}-${padStr(day)}`;
    
    return tasks.filter((t) => {
      const dl = t.deadlineInternal || t.deadlineDJP;
      return dl === testDateStr;
    });
  };

  return (
    <div className="space-y-6">
      {/* Calendar Header Switcher */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Kalender Deadline Pajak</h2>
          <p className="text-xs text-slate-500 mt-0.5">Pantau seluruh batas penyerahan SSP & pelaporan SPT bulanan secara visual</p>
        </div>

        <div className="flex items-center gap-3 bg-slate-100 p-1.5 rounded-xl border border-slate-205/60">
          <button
            onClick={handlePrevMonth}
            className="p-1 px-2.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 shadow-xs rounded-lg text-xs font-bold transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-extrabold text-slate-800 font-sans px-3">
            {monthNames[currentMonth]} {currentYear}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1 px-2.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 shadow-xs rounded-lg text-xs font-bold transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calendar Main Grid Board */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        {/* Days of Week header */}
        <div className="grid grid-cols-7 text-center border-b border-slate-100 bg-slate-50/50 py-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
          <div>Minggu</div>
          <div>Senin</div>
          <div>Selasa</div>
          <div>Rabu</div>
          <div>Kamis</div>
          <div>Jumat</div>
          <div>Sabtu</div>
        </div>

        {/* Days Matrix */}
        <div className="grid grid-cols-7 min-h-[500px]">
          {calendarCells.map((cell, idx) => {
            if (cell === null) {
              return (
                <div key={`empty-${idx}`} className="bg-slate-25/40 border-r border-b border-slate-100 min-h-[90px]" />
              );
            }

            const dayTasks = getTasksForDay(cell);

            return (
              <div
                key={`day-${cell}`}
                className="border-r border-b border-slate-100 p-2 min-h-[95px] flex flex-col gap-1 hover:bg-slate-50/40 transition-colors"
              >
                {/* Day num */}
                <span className="text-xs font-extrabold text-slate-700 font-sans mb-1 select-none block">
                  {cell}
                </span>

                {/* Day tasks cards */}
                <div className="flex-1 overflow-y-auto space-y-1 pr-0.5 custom-scrollbar max-h-[85px]">
                  {dayTasks.map((t) => {
                    const ent = entities.find((e) => e.id === t.entityId);
                    
                    // Style chip based on status
                    let statusColor = "bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200";
                    if (t.status === "selesai") {
                      statusColor = "bg-[#e8fbf1] text-emerald-800 border-emerald-200 hover:bg-emerald-100";
                    } else if (t.status === "proses") {
                      statusColor = "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100";
                    } else if (t.status === "terlambat") {
                      statusColor = "bg-rose-50 text-red-800 border-rose-200 hover:bg-rose-100 animate-pulse";
                    }

                    return (
                      <div
                        key={t.id}
                        onClick={() => onOpenWorksheet(t)}
                        className={`p-1.5 rounded-lg border text-[10px] font-bold leading-tight cursor-pointer transition-all select-none truncate ${statusColor}`}
                        title={`${t.title} [WP: ${ent?.name || "Klien"}]`}
                      >
                        <span className="uppercase block text-[8px] font-extrabold text-[#64748b] leading-none mb-0.5">
                          {CATEGORIES[t.category]?.label.split(" ")[0]}
                        </span>
                        <span className="block font-semibold truncate text-[#1e293b]">
                          {t.title}
                        </span>
                        <span className="block text-[8px] font-medium text-[#475569] truncate">
                          WP: {ent?.name.replace(/\(OP\)/gi, "").trim()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
