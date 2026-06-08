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
import { useRepairCases } from "./hooks/useRepairCases";
import { useRepairTemplates } from "./hooks/useRepairTemplates";
import { useRepairMaster } from "./hooks/useRepairMaster";
import RepairList from "./pages/RepairList";
import RepairForm from "./pages/RepairForm";
import RepairDetail from "./pages/RepairDetail";
import RepairTemplates from "./pages/RepairTemplates";

import { Entity, Task, TaskStatus } from "./types";
import { triggerMonthlyRecurringTasks } from "./utils/storage";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./utils/firebase";
import {
  signInWithGoogle,
  logOutUser,
  seedDefaultEntitiesForUser,
  fetchUserEntities,
  addEntityToFirestore,
  updateEntityInFirestore,
  deleteEntityFromFirestore,
  fetchUserTasks,
  saveBulkTasksToFirestore,
  saveTaskInFirestore,
  updateTaskStatusInFirestore,
  deleteTaskFromFirestore,
  updateTaskInFirestore,
} from "./utils/firebaseStorage";


import { AlertCircle, CheckCircle, Info, Sparkles, LogIn, Lock } from "lucide-react";

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  
  // Repair Container States & Hooks
  const {
    cases: repairCases,
    loading: repairCasesLoading,
    addCase: addRepairCase,
    updateCase: updateRepairCase,
    deleteCase: deleteRepairCase,
    uploadCaseFile,
  } = useRepairCases(currentUser?.uid || null, currentUser?.displayName || null);

  const {
    templates: repairTemplates,
    loading: repairTemplatesLoading,
    saveTemplate: saveRepairTemplate,
    resetTemplate: resetRepairTemplate,
  } = useRepairTemplates(currentUser?.uid || null);

  const {
    customers: repairCustomers,
    pelayarans: repairPelayarans,
    depos: repairDepos,
    addCustomer: addRepairCustomer,
    updateCustomer: updateRepairCustomer,
    removeCustomer: removeRepairCustomer,
    addPelayaran: addRepairPelayaran,
    updatePelayaran: updateRepairPelayaran,
    removePelayaran: removeRepairPelayaran,
    addDepo: addRepairDepo,
    updateDepo: updateRepairDepo,
    removeDepo: removeRepairDepo,
  } = useRepairMaster(currentUser?.uid || null);

  const [repairSubView, setRepairSubView] = useState<"list" | "form" | "detail">("list");
  const [selectedRepairCaseId, setSelectedRepairCaseId] = useState<string | null>(null);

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

  // Load dynamic database once authenticated via real-time Firebase Auth listener
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        setIsLoggingIn(false);
        
        try {
          // 1. Fetch taxpayer entities owned by user
          let loadedEntities = await fetchUserEntities(user.uid);
          if (loadedEntities.length === 0) {
            // Seed defaults first if taxpayer profile registry is empty
            loadedEntities = await seedDefaultEntitiesForUser(user.uid);
            showToast("Database awal berhasil didesentralisasi ke data referensi default PT & OP", "success");
          }
          setEntities(loadedEntities);

          // 2. Fetch tasks
          const loadedTasks = await fetchUserTasks(user.uid);

          // 3. Trigger Monthly auto-recurring tasks (PT getting 5 tasks, OP getting PPh)
          const { updatedTasks, createdCount, label } = triggerMonthlyRecurringTasks(loadedEntities, loadedTasks);

          if (createdCount > 0) {
            // Filter and prepare tasks that don't exist yet
            const incomingNewTasks = updatedTasks.filter((item) => !loadedTasks.some((existing) => existing.id === item.id));
            const localizedNewTasks = incomingNewTasks.map((t) => ({ ...t, userId: user.uid }));
            
            await saveBulkTasksToFirestore(localizedNewTasks);
            
            // Re-fetch clean list
            const finalTasks = await fetchUserTasks(user.uid);
            setTasks(finalTasks);
            
            showToast(
              `🎉 ${createdCount} Tugas auto-recurring baru berhasil di-generate untuk periode ${label}!`,
              "success"
            );
          } else {
            setTasks(loadedTasks);
          }
        } catch (err: any) {
          console.error("Firebase sync error:", err);
          showToast(`Gagal memuat database cloud: ${err.message}`, "error");
        }
      } else {
        setCurrentUser(null);
        setEntities([]);
        setTasks([]);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const handleLoginGoogleReal = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoggingIn(true);
    try {
      const u = await signInWithGoogle();
      setCurrentUser(u);
      showToast("Selamat datang kembali! Otentikasi perpajakan Google berhasil.", "success");
    } catch (err: any) {
      console.error(err);
      showToast(`Otentikasi dibatalkan: ${err.message || ""}`, "error");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logOutUser();
    setCurrentUser(null);
    setAiAnalysis("");
    setActiveTab("dashboard");
    showToast("Sesi berhasil diakhiri.", "info");
  };


  // CRUD Operations: ENTITY
  const handleAddEntity = async (entData: Omit<Entity, "id" | "createdAt" | "userId">) => {
    if (!currentUser) return;
    try {
      const newEnt = await addEntityToFirestore(entData, currentUser.uid);
      setEntities((prev) => [newEnt, ...prev]);
      showToast(`Wajib Pajak "${newEnt.name}" berhasil ditambahkan!`, "success");
    } catch (err: any) {
      showToast(`Gagal menambahkan Wajib Pajak: ${err.message}`, "error");
    }
  };

  const handleUpdateEntity = async (updatedEnt: Entity) => {
    if (!currentUser) return;
    try {
      await updateEntityInFirestore(updatedEnt);
      setEntities((prev) => prev.map((e) => (e.id === updatedEnt.id ? updatedEnt : e)));
      showToast(`Profil "${updatedEnt.name}" berhasil diperbarui`, "success");
    } catch (err: any) {
      showToast(`Gagal memperbarui profil Wajib Pajak: ${err.message}`, "error");
    }
  };

  const handleDeleteEntity = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteEntityFromFirestore(id, currentUser.uid);
      setEntities((prev) => prev.filter((e) => e.id !== id));
      setTasks((prev) => prev.filter((t) => t.entityId !== id));
      showToast("Wajib Pajak beserta tugas terpautnya berhasil dihapus", "info");
    } catch (err: any) {
      showToast(`Gagal menghapus Wajib Pajak: ${err.message}`, "error");
    }
  };

  // CRUD Operations: TASKS
  const handleSaveTask = async (taskData: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt"> & { id?: string }) => {
    if (!currentUser) return;
    try {
      const saved = await saveTaskInFirestore(taskData, currentUser.uid);
      const freshlyLoaded = await fetchUserTasks(currentUser.uid);
      setTasks(freshlyLoaded);
      setIsTaskFormOpen(false);
      setEditingTask(null);
      showToast(taskData.id ? "Detail tugas berhasil diperbarui" : `Tugas "${saved.title}" berhasil dijadwalkan!`, "success");
    } catch (err: any) {
      showToast(`Gagal menyimpan tugas: ${err.message}`, "error");
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteTaskFromFirestore(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast("Tugas dibatalkan dan dihapus", "info");
    } catch (err: any) {
      showToast(`Gagal menghapus tugas: ${err.message}`, "error");
    }
  };

  const handleUpdateTaskStatusOnly = async (taskId: string, newStatus: TaskStatus) => {
    if (!currentUser) return;
    try {
      await updateTaskStatusInFirestore(taskId, newStatus);
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === taskId) {
            return {
              ...t,
              status: newStatus,
              updatedAt: Date.now(),
              completedAt: newStatus === "selesai" ? Date.now() : null,
            };
          }
          return t;
        })
      );
      showToast("Status progres diperbarui", "success");
    } catch (err: any) {
      showToast(`Gagal memperbarui status: ${err.message}`, "error");
    }
  };

  // Worksheet save
  const handleSaveWorksheet = async (taskId: string, worksheetData: Task["worksheet"], forceStatus?: "selesai" | "proses") => {
    if (!currentUser) return;
    const taskToSave = tasks.find((t) => t.id === taskId);
    if (!taskToSave) return;

    let finalStatus = taskToSave.status;
    if (forceStatus) {
      finalStatus = forceStatus;
    } else {
      // auto move to 'proses' if they begin ticking off checklist items or fill notes
      const isChecklistTicked = worksheetData.checklist.some((c) => c.done);
      const hasFormData = Object.keys(worksheetData.formData).length > 0;
      if ((isChecklistTicked || hasFormData) && taskToSave.status === "belum") {
        finalStatus = "proses";
      }
    }

    const timestamp = Date.now();
    const updatedTask: Task = {
      ...taskToSave,
      status: finalStatus,
      worksheet: worksheetData,
      updatedAt: timestamp,
      completedAt: finalStatus === "selesai" ? timestamp : taskToSave.completedAt,
    };

    try {
      await updateTaskInFirestore(updatedTask);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      showToast("Lembar kerja berhasil disimpan!", "success");
    } catch (err: any) {
      showToast(`Gagal menyimpan lembar kerja: ${err.message}`, "error");
    }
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
  const handleTriggerSeedOriginal = async () => {
    if (!currentUser) return;
    try {
      // Clear user's tasks and entities in Firestore, then re-seed
      const entitiesSnapshot = await fetchUserEntities(currentUser.uid);
      const deletePromises = entitiesSnapshot.map((ent) => deleteEntityFromFirestore(ent.id, currentUser.uid));
      await Promise.all(deletePromises);
      
      const seeded = await seedDefaultEntitiesForUser(currentUser.uid);
      setEntities(seeded);
      setTasks([]);
      
      const { updatedTasks } = triggerMonthlyRecurringTasks(seeded, []);
      const localizedNewTasks = updatedTasks.map((t) => ({ ...t, userId: currentUser.uid }));
      await saveBulkTasksToFirestore(localizedNewTasks);
      
      const freshlyLoadedTasks = await fetchUserTasks(currentUser.uid);
      setTasks(freshlyLoadedTasks);
      
      showToast("Database berhasil didesentralisasi ke data referensi default PT & OP", "success");
    } catch (err: any) {
      showToast(`Gagal mereset & menyemai database: ${err.message}`, "error");
    }
  };

  // Clean data erase wipe
  const handleClearAllLocalData = async () => {
    if (!currentUser) return;
    try {
      const entitiesSnapshot = await fetchUserEntities(currentUser.uid);
      const deletePromises = entitiesSnapshot.map((ent) => deleteEntityFromFirestore(ent.id, currentUser.uid));
      await Promise.all(deletePromises);
      
      setEntities([]);
      setTasks([]);
      setAiAnalysis("");
      showToast("Seluruh database cloud untuk akun Anda berhasil dikosongkan permanen", "info");
    } catch (err: any) {
      showToast(`Gagal mengosongkan database: ${err.message}`, "error");
    }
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
      case "repair": {
        const activeCase = repairCases.find((c) => c.id === selectedRepairCaseId);
        
        if (repairSubView === "form") {
          return (
            <RepairForm
              userId={currentUser.uid}
              editingCase={activeCase || null}
              customers={repairCustomers}
              pelayarans={repairPelayarans}
              depos={repairDepos}
              onSave={async (caseData) => {
                if (activeCase) {
                  await updateRepairCase(caseData);
                } else {
                  await addRepairCase(caseData);
                }
              }}
              onCancel={() => setRepairSubView("list")}
              onShowToast={showToast}
            />
          );
        }

        if (repairSubView === "detail" && activeCase) {
          return (
            <RepairDetail
              kasus={activeCase}
              customers={repairCustomers}
              pelayarans={repairPelayarans}
              depos={repairDepos}
              user={currentUser}
              onUpdateCase={updateRepairCase}
              onBackList={() => setRepairSubView("list")}
              onShowToast={showToast}
            />
          );
        }

        return (
          <RepairList
            cases={repairCases}
            customers={repairCustomers}
            pelayarans={repairPelayarans}
            depos={repairDepos}
            onSelectCase={(caseId) => {
              setSelectedRepairCaseId(caseId);
              setRepairSubView("detail");
            }}
            onAddCase={() => {
              setSelectedRepairCaseId(null);
              setRepairSubView("form");
            }}
            onShowToast={showToast}
            onAddCustomer={addRepairCustomer}
            onUpdateCustomer={updateRepairCustomer}
            onDeleteCustomer={removeRepairCustomer}
            onAddPelayaran={addRepairPelayaran}
            onUpdatePelayaran={updateRepairPelayaran}
            onDeletePelayaran={removeRepairPelayaran}
            onAddDepo={addRepairDepo}
            onUpdateDepo={updateRepairDepo}
            onDeleteDepo={removeRepairDepo}
          />
        );
      }
      case "repair_templates":
        return (
          <RepairTemplates
            templates={repairTemplates}
            loading={repairTemplatesLoading}
            onSaveTemplate={saveRepairTemplate}
            onResetTemplate={resetRepairTemplate}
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
            <p>Kelola SPT Masa PPh PT & Orang Pribadi secara terpusat dengan sinkronisasi Firebase Cloud Database</p>
          </div>

          {/* Secure Firebase OAuth button login */}
          <form onSubmit={handleLoginGoogleReal} className="space-y-4">
            <div className="text-center text-xs text-slate-400 py-2">
              Masuk dengan aman menggunakan Google Single Sign-On (SSO) untuk memverifikasi akun Anda.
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
            <span>Kepatuhan enkripsi data cloud SSL aktif</span>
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
              {activeTab === "repair" && "Manajemen Repair Kontainer"}
              {activeTab === "repair_templates" && "Pengaturan Template Dokumen"}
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
