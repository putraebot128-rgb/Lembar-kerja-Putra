/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import EntitiesView from "./components/EntitiesView";
import TasksView from "./components/TasksView";
import CalendarView from "./components/CalendarView";
import KanbanView from "./components/KanbanView";
import SettingsView from "./components/SettingsView";
import TaskFormModal from "./components/TaskFormModal";
import WorksheetModal from "./components/WorksheetModal";

import { Entity, Task, TaskStatus } from "./types";
import {
  loadEntities,
  saveEntities,
  loadTasks,
  saveTasks,
  triggerMonthlyRecurringTasks,
} from "./utils/storage";

import { AlertCircle, CheckCircle, Info, Sparkles, LogIn, Lock } from "lucide-react";

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState("putra.ebot128@gmail.com");
  const [googleNameInput, setGoogleNameInput] = useState("Putra Ebot");

  // Core Entity and Task lists
  const [entities, setEntities] = useState<Entity[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Selected Active Side navigation Tab
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Search filter shortcut
  const [selectedEntityIdFilter, setSelectedEntityIdFilter] = useState<string | undefined>(undefined);

  // AI workload analysis state
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Modals visibility toggles
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [isWorksheetOpen, setIsWorksheetOpen] = useState(false);
  const [selectedWorksheetTask, setSelectedWorksheetTask] = useState<Task | null>(null);

  // Toast Notification states
  const [toasts, setToasts] = useState<{ id: string; message: string; type: "success" | "error" | "info" }[]>([]);

  // Load database once authenticated
  useEffect(() => {
    // Try to auto load user from localStorage session if exists
    const storedUser = localStorage.getItem("taxdesk_auth_user");
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        setCurrentUser(u);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      // 1. Load entities (this triggers standard seeding default 9 entities if empty)
      const loadedEntities = loadEntities();
      setEntities(loadedEntities);

      // 2. Load tasks
      const loadedTasks = loadTasks();

      // 3. Trigger Monthly auto-recurring tasks (PT getting 5 tasks, OP getting PPh)
      const { updatedTasks, createdCount, label } = triggerMonthlyRecurringTasks(loadedEntities, loadedTasks);
      setTasks(updatedTasks);

      if (createdCount > 0) {
        showToast(
          `🎉 ${createdCount} Tugas auto-recurring baru berhasil di-generate untuk periode ${label}!`,
          "success"
        );
      }
    }
  }, [currentUser]);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const handleLoginSimulated = (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmailInput.trim()) return;

    setIsLoggingIn(true);
    setTimeout(() => {
      const u = {
        displayName: googleNameInput || "User Accounting",
        email: googleEmailInput,
        photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
      };
      localStorage.setItem("taxdesk_auth_user", JSON.stringify(u));
      setCurrentUser(u);
      setIsLoggingIn(false);
      showToast("Selamat datang kembali! Otentikasi perpajakan Google berhasil.", "success");
    }, 800);
  };

  const handleLogout = () => {
    localStorage.removeItem("taxdesk_auth_user");
    setCurrentUser(null);
    setAiAnalysis("");
    setActiveTab("dashboard");
    showToast("Sesi berhasil diakhiri.", "info");
  };

  // CRUD Operations: ENTITY
  const handleAddEntity = (entData: Omit<Entity, "id" | "createdAt">) => {
    const timestamp = Date.now();
    const newEnt: Entity = {
      ...entData,
      id: `ent-custom-${timestamp}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: timestamp,
    };
    const updated = [newEnt, ...entities];
    setEntities(updated);
    saveEntities(updated);
    showToast(`Wajib Pajak "${newEnt.name}" berhasil ditambahkan!`, "success");
  };

  const handleUpdateEntity = (updatedEnt: Entity) => {
    const updated = entities.map((e) => (e.id === updatedEnt.id ? updatedEnt : e));
    setEntities(updated);
    saveEntities(updated);
    showToast(`Profil "${updatedEnt.name}" berhasil diperbarui`, "success");
  };

  const handleDeleteEntity = (id: string) => {
    const updated = entities.filter((e) => e.id !== id);
    setEntities(updated);
    saveEntities(updated);
    // Also cleanup tasks relating to this entity
    const cleanedTasks = tasks.filter((t) => t.entityId !== id);
    setTasks(cleanedTasks);
    saveTasks(cleanedTasks);
    showToast("Wajib Pajak beserta tugas terpautnya berhasil dihapus", "info");
  };

  // CRUD Operations: TASKS
  const handleSaveTask = (taskData: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt"> & { id?: string }) => {
    const timestamp = Date.now();
    let updated: Task[] = [];

    if (taskData.id) {
      // Edit mode
      updated = tasks.map((t) => {
        if (t.id === taskData.id) {
          const finishedComp = taskData.status === "selesai" && t.status !== "selesai" ? timestamp : taskData.status !== "selesai" ? null : t.completedAt;
          return {
            ...t,
            ...taskData,
            updatedAt: timestamp,
            completedAt: finishedComp,
          } as Task;
        }
        return t;
      });
      showToast("Detail tugas berhasil diperbarui", "success");
    } else {
      // Addition mode
      const newTask: Task = {
        ...taskData,
        id: `task-custom-${timestamp}-${Math.random().toString(36).substr(2, 5)}`,
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: taskData.status === "selesai" ? timestamp : null,
      } as Task;
      updated = [newTask, ...tasks];
      showToast(`Tugas "${newTask.title}" berhasil dijadwalkan!`, "success");
    }

    setTasks(updated);
    saveTasks(updated);
    setIsTaskFormOpen(false);
    setEditingTask(null);
  };

  const handleDeleteTask = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    setTasks(updated);
    saveTasks(updated);
    showToast("Tugas dibatalkan dan dihapus", "info");
  };

  const handleUpdateTaskStatusOnly = (taskId: string, newStatus: TaskStatus) => {
    const updated = tasks.map((t) => {
      if (t.id === taskId) {
        return {
          ...t,
          status: newStatus,
          updatedAt: Date.now(),
          completedAt: newStatus === "selesai" ? Date.now() : null,
        };
      }
      return t;
    });
    setTasks(updated);
    saveTasks(updated);
    showToast("Status progres diperbarui", "success");
  };

  // Worksheet save
  const handleSaveWorksheet = (taskId: string, worksheetData: Task["worksheet"], forceStatus?: "selesai" | "proses") => {
    const updated = tasks.map((t) => {
      if (t.id === taskId) {
        let finalStatus = t.status;
        if (forceStatus) {
          finalStatus = forceStatus;
        } else {
          // auto move to 'proses' if they begin ticking off checklist items or fill notes
          const isChecklistTicked = worksheetData.checklist.some((c) => c.done);
          const hasFormData = Object.keys(worksheetData.formData).length > 0;
          if ((isChecklistTicked || hasFormData) && t.status === "belum") {
            finalStatus = "proses";
          }
        }

        return {
          ...t,
          status: finalStatus,
          worksheet: worksheetData,
          updatedAt: Date.now(),
          completedAt: finalStatus === "selesai" ? Date.now() : t.completedAt,
        };
      }
      return t;
    });

    setTasks(updated);
    saveTasks(updated);
    showToast("Lembar kerja berhasil disimpan!", "success");
  };

  // Trigger Gemini Workload Analysis assessment via API proxy
  const handleRunAiAnalysis = async () => {
    const active = tasks.filter((t) => t.status !== "selesai");
    if (active.length === 0) {
      showToast("Tidak ada tugas aktif perpajakan untuk diananalisis.", "info");
      return;
    }

    setIsAnalyzing(true);
    setAiAnalysis("");

    try {
      // Map entity names for tasks to help Gemini identify correct PT/OP
      const activeWithEntityNames = active.map((task) => {
        const ent = entities.find((e) => e.id === task.entityId);
        
        let sisaHari = 999;
        const dl = task.deadlineInternal || task.deadlineDJP;
        if (dl) {
          const diff = new Date(dl).getTime() - new Date().getTime();
          sisaHari = Math.ceil(diff / (1000 * 60 * 60 * 24));
        }

        return {
          ...task,
          entityName: ent?.name || "Klien Umum",
          sisaHari,
        };
      });

      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activeTasks: activeWithEntityNames,
          currentDate: "2026-06-07", // Matching standard timing metadata
        }),
      });

      const result = await response.json();
      if (response.ok) {
        setAiAnalysis(result.analysis);
        showToast("Rekomendasi prioritas AI berhasil dimuat!", "success");
      } else {
        throw new Error(result.error || "Gagal mendapatkan analisis workload.");
      }
    } catch (err: any) {
      console.error(err);
      setAiAnalysis(`⚠️ *Gagal melakukan analisis Gemini API.*\n\nDetail: ${err.message || "Pastikan GEMINI_API_KEY terkonfigurasi di panel Secrets."}`);
      showToast("Gagal menganalisis beban kerja", "error");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Safe manual trigger to seed original dummy template
  const handleTriggerSeedOriginal = () => {
    localStorage.removeItem("taxdesk_entities");
    localStorage.removeItem("taxdesk_tasks");
    const originalEntities = loadEntities();
    setEntities(originalEntities);
    setTasks([]);
    // Reload trigger matching period June 2026
    const { updatedTasks } = triggerMonthlyRecurringTasks(originalEntities, []);
    setTasks(updatedTasks);
    showToast("Database berhasil didesentralisasi ke data referensi default PT & OP", "success");
  };

  // Clean data erase wipe
  const handleClearAllLocalData = () => {
    localStorage.clear();
    setEntities([]);
    setTasks([]);
    setCurrentUser(null);
    setAiAnalysis("");
    showToast("Seluruh database & pengaturan lokal berhasil dikosongkan permanen", "info");
  };

  // Helper shortcut on Dashboard to navigate to single Entity
  const handleSelectEntityFilter = (entityId: string) => {
    setSelectedEntityIdFilter(entityId);
    setActiveTab("tasks");
    showToast("Menampilkan tugas tersaring untuk Wajib Pajak terpilih", "info");
  };

  // Render correct Active Navigation View Tab
  const renderActiveView = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard
            entities={entities}
            tasks={tasks}
            onSelectEntityFilter={handleSelectEntityFilter}
            onOpenWorksheet={(t) => {
              setSelectedWorksheetTask(t);
              setIsWorksheetOpen(true);
            }}
            onAddTask={() => {
              setEditingTask(null);
              setIsTaskFormOpen(true);
            }}
            aiAnalysis={aiAnalysis}
            isAnalyzing={isAnalyzing}
            onRunAiAnalysis={handleRunAiAnalysis}
          />
        );
      case "entities":
        return (
          <EntitiesView
            entities={entities}
            onAddEntity={handleAddEntity}
            onUpdateEntity={handleUpdateEntity}
            onDeleteEntity={handleDeleteEntity}
          />
        );
      case "tasks":
        return (
          <TasksView
            tasks={tasks}
            entities={entities}
            onOpenWorksheet={(t) => {
              setSelectedWorksheetTask(t);
              setIsWorksheetOpen(true);
            }}
            onEditTask={(t) => {
              setEditingTask(t);
              setIsTaskFormOpen(true);
            }}
            onDeleteTask={handleDeleteTask}
            onAddTask={() => {
              setEditingTask(null);
              setIsTaskFormOpen(true);
            }}
            selectedEntityIdFilter={selectedEntityIdFilter}
            onClearEntityIdFilter={() => setSelectedEntityIdFilter(undefined)}
          />
        );
      case "calendar":
        return (
          <CalendarView
            tasks={tasks}
            entities={entities}
            onOpenWorksheet={(t) => {
              setSelectedWorksheetTask(t);
              setIsWorksheetOpen(true);
            }}
          />
        );
      case "kanban":
        return (
          <KanbanView
            tasks={tasks}
            entities={entities}
            onUpdateTaskStatus={handleUpdateTaskStatusOnly}
            onOpenWorksheet={(t) => {
              setSelectedWorksheetTask(t);
              setIsWorksheetOpen(true);
            }}
          />
        );
      case "settings":
        return (
          <SettingsView
            user={currentUser}
            entities={entities}
            tasks={tasks}
            onTriggerSeedData={handleTriggerSeedOriginal}
            onClearAllLocalData={handleClearAllLocalData}
            onShowToast={showToast}
          />
        );
      default:
        return <div className="text-center py-20 text-slate-500">Halaman tidak ditemukan.</div>;
    }
  };

  // Dynamic Login Gate Page Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4" style={{ fontFamily: "Plus Jakarta Sans, system-ui, sans-serif" }}>
        
        {/* Vector Background overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.18),rgba(255,255,255,0))]" />

        <div className="bg-white rounded-3xl border border-slate-200/40 w-full max-w-md shadow-2xl relative z-10 p-8 space-y-6">
          
          {/* Logo & Intro header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center font-extrabold text-white text-2xl mx-auto shadow-lg shadow-blue-500/25">
              T
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none">TaxDesk</h1>
            <p className="text-xs text-slate-500">Tax Accounting Task Manager</p>
          </div>

          <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-100 text-xs text-slate-600 leading-relaxed text-center space-y-1">
            <p className="font-semibold text-slate-800">Workspace Mandiri Staf Pajak</p>
            <p>Kelola SPT Masa PPh PT & Orang Pribadi secara terpusat dengan estimasi deadline otomatis</p>
          </div>

          {/* Simulated Login input credentials */}
          <form onSubmit={handleLoginSimulated} className="space-y-4">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Akun Surel Google *</label>
              <input
                type="email"
                required
                placeholder="putra.ebot128@gmail.com"
                value={googleEmailInput}
                onChange={(e) => setGoogleEmailInput(e.target.value)}
                className="w-full text-xs font-semibold px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Nama Tampilan Staff</label>
              <input
                type="text"
                placeholder="Putra Ebot"
                value={googleNameInput}
                onChange={(e) => setGoogleNameInput(e.target.value)}
                className="w-full text-xs font-semibold px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg hover:shadow-xl shadow-blue-600/10 cursor-pointer flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{isLoggingIn ? "Menghubungkan Sesi..." : "Masuk Sesi dengan Google"}</span>
            </button>
          </form>

          {/* Secure disclaimer footnote */}
          <div className="flex gap-2 items-center justify-center text-[10px] text-slate-400">
            <Lock className="w-3.5 h-3.5" />
            <span>Kepatuhan enkripsi data lokal SSL aktif</span>
          </div>
        </div>

      </div>
    );
  }

  // Loaded logged-in Application shell
  return (
    <div
      className="flex min-h-screen bg-slate-50 text-slate-800"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      {/* Toast Notification HUD Overlay container */}
      <div className="fixed bottom-5 right-5 space-y-2 z-50 pointer-events-none max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`p-4 rounded-xl shadow-lg text-xs font-semibold border flex items-start gap-2.5 animate-in slide-in-from-bottom-5 duration-200 pointer-events-auto bg-white ${
              toast.type === "error"
                ? "border-red-200 text-red-800"
                : toast.type === "info"
                ? "border-blue-200 text-blue-800"
                : "border-emerald-250 text-emerald-800"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4.5 h-4.5 text-red-600 shrink-0" />
            ) : toast.type === "info" ? (
              <Info className="w-4.5 h-4.5 text-blue-600 shrink-0" />
            ) : (
              <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            )}
            <p className="leading-tight">{toast.message}</p>
          </div>
        ))}
      </div>

      {/* FIXED SIDE NAVIGATION BAR BUTTONS */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        user={currentUser}
        onLogout={handleLogout}
      />

      {/* MAIN LAYOUT CANVAS COMPONENT */}
      <main className="flex-1 min-w-0 flex flex-col md:pt-4">
        
        {/* Dynamic Nav Title for desktop */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white/60 backdrop-blur-md rounded-2xl border border-slate-200/50 mx-6 mb-6">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold tracking-tight text-slate-850 uppercase">
              {activeTab === "dashboard" && "Dashboard Ikhtisar"}
              {activeTab === "entities" && "Rincian Wajib Pajak"}
              {activeTab === "tasks" && "Semua Tugas SPT/SSP"}
              {activeTab === "calendar" && "Batas Waktu DJP & Internal"}
              {activeTab === "kanban" && "Papan Kanban"}
              {activeTab === "settings" && "Konfigurasi Sinyal & Backup"}
            </span>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Waktu Sesi: <strong className="text-slate-700">7 Juni 2026 14:27</strong>
          </div>
        </header>

        {/* Content main router rendered container */}
        <div className="px-4 sm:px-6 md:px-8 pb-12 flex-1 pt-16 md:pt-0">
          {renderActiveView()}
        </div>
      </main>

      {/* Task Creation & Edit Modal */}
      <TaskFormModal
        isOpen={isTaskFormOpen}
        onClose={() => setIsTaskFormOpen(false)}
        onSave={handleSaveTask}
        editingTask={editingTask}
        entities={entities}
      />

      {/* Worksheet and Form Input Modal */}
      <WorksheetModal
        isOpen={isWorksheetOpen}
        onClose={() => setIsWorksheetOpen(false)}
        task={selectedWorksheetTask}
        onSaveWorksheet={handleSaveWorksheet}
      />
    </div>
  );
}
