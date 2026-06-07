/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Entity, Task, CHECKLIST_TEMPLATES, DEADLINE_DJP, CategoryKey } from "../types";

const ENTITIES_KEY = "taxdesk_entities";
const TASKS_KEY = "taxdesk_tasks";
const DISMISSED_ALERTS_KEY = "taxdesk_dismissed_alerts";
const ALERT_SETTINGS_KEY = "taxdesk_alert_settings";

// Initial seed data for PT (2) and OP (7)
export const DEFAULT_ENTITIES: Omit<Entity, "id" | "createdAt">[] = [
  { name: "PT Maju Bersama", type: "PT", npwp: "01.234.567.8-012.000", keterangan: "Manufaktur & Perdagangan umum. Omset > 4.8M" },
  { name: "PT Jaya Mandiri", type: "PT", npwp: "02.987.654.3-021.000", keterangan: "Jasa konstruksi dan konsultasi bisnis" },
  { name: "Budi Santoso (OP)", type: "OP", npwp: "09.111.222.3-011.000", keterangan: "Wajib Pajak Orang Pribadi - PPh Final UMKM 0.5%" },
  { name: "Ani Wijaya (OP)", type: "OP", npwp: "09.222.333.4-012.000", keterangan: "Wajib Pajak OP - Toko Kelontong, PPh Final UMKM 0.5%" },
  { name: "Hendra Wijaya (OP)", type: "OP", npwp: "09.333.444.5-013.000", keterangan: "Wajib Pajak OP - Peternakan, PPh Final UMKM 0.5%" },
  { name: "Siti Rahma (OP)", type: "OP", npwp: "09.444.555.6-014.000", keterangan: "Wajib Pajak OP - Kuliner, PPh Final UMKM 0.5%" },
  { name: "Dewi Lestari (OP)", type: "OP", npwp: "09.555.666.7-015.000", keterangan: "Wajib Pajak OP - Desainer Freelance, PPh Final UMKM 0.5%" },
  { name: "Ahmad Fauzi (OP)", type: "OP", npwp: "09.666.777.8-016.000", keterangan: "Wajib Pajak OP - Bengkel Motor, PPh Final UMKM 0.5%" },
  { name: "Rudi Hermawan (OP)", type: "OP", npwp: "09.777.888.9-017.000", keterangan: "Wajib Pajak OP - Apotek, PPh Final UMKM 0.5%" },
];

export const getAlertSettings = (): { h1: boolean; h3: boolean; h7: boolean } => {
  const data = localStorage.getItem(ALERT_SETTINGS_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // ignore
    }
  }
  return { h1: true, h3: true, h7: true };
};

export const saveAlertSettings = (settings: { h1: boolean; h3: boolean; h7: boolean }) => {
  localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify(settings));
};

export const getDismissedAlerts = (): string[] => {
  const data = localStorage.getItem(DISMISSED_ALERTS_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // ignore
    }
  }
  return [];
};

export const dismissAlert = (taskId: string) => {
  const dismissed = getDismissedAlerts();
  if (!dismissed.includes(taskId)) {
    dismissed.push(taskId);
    localStorage.setItem(DISMISSED_ALERTS_KEY, JSON.stringify(dismissed));
  }
};

export const resetDismissedAlerts = () => {
  localStorage.removeItem(DISMISSED_ALERTS_KEY);
};

export const loadEntities = (): Entity[] => {
  const localData = localStorage.getItem(ENTITIES_KEY);
  if (localData) {
    try {
      return JSON.parse(localData);
    } catch {
      // ignore
    }
  }

  // Generate Seed Data
  const timestamp = Date.now();
  const seeded: Entity[] = DEFAULT_ENTITIES.map((ent, idx) => ({
    ...ent,
    id: `ent-${idx + 1}-${timestamp}`,
    createdAt: timestamp,
  }));
  localStorage.setItem(ENTITIES_KEY, JSON.stringify(seeded));
  return seeded;
};

export const saveEntities = (entities: Entity[]) => {
  localStorage.setItem(ENTITIES_KEY, JSON.stringify(entities));
};

export const getDeadlineStatus = (deadlineStr: string | null) => {
  if (!deadlineStr) return { color: "green", label: "N/A", days: 999 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dlDate = new Date(deadlineStr);
  dlDate.setHours(0, 0, 0, 0);
  
  const diffTime = dlDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    return { color: "red", label: `Terlambat ${Math.abs(diffDays)} hari`, days: diffDays };
  }
  if (diffDays === 0) {
    return { color: "red", label: "Hari ini", days: diffDays };
  }
  if (diffDays <= 3) {
    return { color: "red", label: `${diffDays} hari lagi`, days: diffDays };
  }
  if (diffDays <= 7) {
    return { color: "yellow", label: `${diffDays} hari lagi`, days: diffDays };
  }
  return { color: "green", label: `${diffDays} hari lagi`, days: diffDays };
};

// Helper to pre-calculate default DJP deadline for a specific month/year
export const calculateDefaultDjpDeadline = (category: CategoryKey, year: number, month: number): string | null => {
  const pad = (num: number) => String(num).padStart(2, "0");
  
  switch (category) {
    case "PPH_21":
    case "PPH_23_26":
      // Setor tanggal 10. (Kita default-kan deadline setor)
      return `${year}-${pad(month)}-${pad(DEADLINE_DJP.PPH_21_SETOR)}`;
    case "PPN": {
      // Akhir bulan berikutnya.
      let nextMonth = month + 1;
      let targetYear = year;
      if (nextMonth > 12) {
        nextMonth = 1;
        targetYear += 1;
      }
      const daysInNextMonth = new Date(targetYear, nextMonth, 0).getDate();
      return `${targetYear}-${pad(nextMonth)}-${pad(daysInNextMonth)}`;
    }
    case "PPH_UMKM":
      return `${year}-${pad(month)}-${pad(DEADLINE_DJP.PPH_UMKM_SETOR)}`;
    case "PPH_BADAN":
      // 30 April tahun berikutnya
      return `${year + 1}-04-${pad(DEADLINE_DJP.SPT_TAHUNAN_BADAN.day)}`;
    default:
      return null;
  }
};

export const loadTasks = (): Task[] => {
  const localData = localStorage.getItem(TASKS_KEY);
  if (localData) {
    try {
      const parsed: Task[] = JSON.parse(localData);
      
      // Auto-update status to 'terlambat' if deadline missed and state is not 'selesai'
      const todayStr = new Date().toISOString().split("T")[0];
      let changed = false;
      const updated = parsed.map(task => {
        const dl = task.deadlineInternal || task.deadlineDJP;
        if (dl && dl < todayStr && task.status !== "selesai" && task.status !== "terlambat") {
          changed = true;
          return { ...task, status: "terlambat" as const, updatedAt: Date.now() };
        }
        return task;
      });
      if (changed) {
        localStorage.setItem(TASKS_KEY, JSON.stringify(updated));
        return updated;
      }
      return parsed;
    } catch {
      // ignore
    }
  }
  return [];
};

export const saveTasks = (tasks: Task[]) => {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
};

// Check for monthly recurring tasks and auto-generate if missing
export const triggerMonthlyRecurringTasks = (entities: Entity[], currentTasks: Task[]): { updatedTasks: Task[]; createdCount: number; label: string } => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1; // 1-12
  const currentYear = now.getFullYear();
  
  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const currentMonthLabel = `${monthNames[currentMonth - 1]} ${currentYear}`;
  
  // Find all monthly recurring tasks we would hope to see for this month:
  // - PPh 21 untuk tiap PT (2)
  // - PPh 23/26 untuk tiap PT (2)
  // - PPN & Faktur untuk tiap PT (2)
  // - PPh UMKM untuk tiap OP (7)
  // - Laporan Keuangan untuk tiap PT (2)

  let createdCount = 0;
  const newTasks: Task[] = [...currentTasks];
  const timestamp = Date.now();

  const createRecurringTask = (entity: Entity, category: CategoryKey, title: string, periodType: "bulanan" | "mingguan") => {
    // Check if task already exists for this entity, category, and month
    const exists = currentTasks.some(t => 
      t.entityId === entity.id && 
      t.category === category && 
      t.periodeLabel === currentMonthLabel
    );

    if (!exists) {
      const defaultDjp = calculateDefaultDjpDeadline(category, currentYear, currentMonth);
      // default internal deadline to 3 days before DJP, or end of month/month mid
      let internalDl = defaultDjp;
      if (defaultDjp) {
        const djpDate = new Date(defaultDjp);
        djpDate.setDate(djpDate.getDate() - 3);
        internalDl = djpDate.toISOString().split("T")[0];
      } else {
        internalDl = `${currentYear}-${String(currentMonth).padStart(2, "0")}-25`;
      }

      const checklistItems = CHECKLIST_TEMPLATES[category]?.map((lbl, i) => ({
        id: `chk-${i}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        label: lbl,
        done: false
      })) || [];

      const newTask: Task = {
        id: `task-rec-${category}-${entity.id}-${currentYear}-${currentMonth}-${Math.random().toString(36).substr(2, 5)}`,
        entityId: entity.id,
        title,
        category,
        periodType,
        periodeLabel: currentMonthLabel,
        deadlineDJP: defaultDjp,
        deadlineInternal: internalDl,
        status: "belum",
        isRecurring: true,
        recurringTemplate: false,
        prioritas: "tinggi",
        notes: `Tugas rutin bulanan otomatis dihasilkan oleh sistem untuk periode ${currentMonthLabel}.`,
        worksheet: {
          checklist: checklistItems,
          formData: {},
          catatan: ""
        },
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null
      };

      newTasks.push(newTask);
      createdCount++;
    }
  };

  entities.forEach(ent => {
    if (ent.type === "PT") {
      createRecurringTask(ent, "PPH_21", `Lapor & Setor PPh 21 - ${ent.name}`, "bulanan");
      createRecurringTask(ent, "PPH_23_26", `Lapor & Setor PPh 23/26 - ${ent.name}`, "bulanan");
      createRecurringTask(ent, "PPN", `Manajemen Faktur & SPT PPN - ${ent.name}`, "bulanan");
      createRecurringTask(ent, "LAP_KEUANGAN", `Penyusunan Laporan Keuangan Bulanan - ${ent.name}`, "bulanan");
    } else if (ent.type === "OP") {
      createRecurringTask(ent, "PPH_UMKM", `Setor PPh Final UMKM 0.5% - ${ent.name}`, "bulanan");
    }
  });

  if (createdCount > 0) {
    saveTasks(newTasks);
  }

  return { updatedTasks: newTasks, createdCount, label: currentMonthLabel };
};
