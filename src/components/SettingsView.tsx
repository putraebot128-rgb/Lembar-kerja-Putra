/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Entity, Task } from "../types";
import { saveAlertSettings, getAlertSettings } from "../utils/storage";
import { User, Shield, Bell, HelpCircle, Download, RefreshCw, Layers, Sparkles } from "lucide-react";

interface SettingsViewProps {
  user: any;
  entities: Entity[];
  tasks: Task[];
  onTriggerSeedData: () => void;
  onClearAllLocalData: () => void;
  onShowToast: (msg: string, type: "success" | "error") => void;
}

export default function SettingsView({
  user,
  entities,
  tasks,
  onTriggerSeedData,
  onClearAllLocalData,
  onShowToast,
}: SettingsViewProps) {
  // Alert preferences
  const [alertConfig, setAlertConfig] = useState(getAlertSettings());

  // Recurring settings (read-only/manageable summary representing standard monthly triggers)
  const templateTasks = [
    { name: "PPh 21 (Karyawan) Masa PT", group: "Badan Usaha (PT)", period: "Bulanan (Hari ke-10 / 20)" },
    { name: "PPh 23/26 Pemotongan Jasa PT", group: "Badan Usaha (PT)", period: "Bulanan (Hari ke-10 / 20)" },
    { name: "PPN & Faktur Keluaran/Masukan PT", group: "Badan Usaha (PT)", period: "Bulanan (Akhir Bulan berikutnya)" },
    { name: "PPh UMKM Final 0.5% OP", group: "Orang Pribadi (OP)", period: "Bulanan (Hari ke-15)" },
    { name: "Laporan Keuangan & Penyesuaian", group: "Badan Usaha (PT)", period: "Bulanan (Hari ke-25)" },
  ];

  const handleToggleAlert = (key: "h1" | "h3" | "h7") => {
    const updated = { ...alertConfig, [key]: !alertConfig[key] };
    setAlertConfig(updated);
    saveAlertSettings(updated);
    onShowToast("Konfigurasi notifikasi berhasil diperbarui", "success");
  };

  // Export database to a downloaded JSON file
  const handleExportData = () => {
    try {
      const backupObj = {
        exportedAt: new Date().toISOString(),
        entities,
        tasks,
        alertSettings: alertConfig,
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `TaxDesk_Backup_${new Date().toISOString().split("T")[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      onShowToast("Ekspor backup JSON berhasil diunduh!", "success");
    } catch {
      onShowToast("Gagal mengekspor data backup", "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight font-sans">Pengaturan Aplikasi & Backup</h2>
        <p className="text-xs text-slate-500 mt-0.5">Kelola preferensi alarm deadline pajak, template auto-recurring, dan ekspor database</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Profile & Notification Preferences */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Section: Profile info read-only */}
          {user && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-slate-800 text-xs font-bold uppercase tracking-wider pb-3 border-b border-slate-100">
                <User className="w-4 h-4 text-blue-600" />
                <span>Profil Akun Terhubung</span>
              </div>
              <div className="flex items-center gap-4">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="w-14 h-14 rounded-full border-2 border-slate-200 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-blue-600 text-white font-extrabold flex items-center justify-center text-lg uppercase shadow-xs">
                    {user.displayName?.[0] || user.email?.[0] || "U"}
                  </div>
                )}
                <div>
                  <h4 className="text-base font-bold text-slate-900 leading-tight">{user.displayName || "Admin TaxDesk"}</h4>
                  <p className="text-sm text-slate-500 mt-0.5">{user.email}</p>
                  <span className="inline-block text-[10px] font-extrabold text-[#15803d] bg-[#f0fdf4] border border-[#bbf7d0] px-2 py-0.5 rounded-full mt-2 uppercase tracking-wide">
                    Otentikasi Google Berhasil
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Section: Alert / Notification Preferences */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-800 text-xs font-bold uppercase tracking-wider pb-3 border-b border-slate-100">
              <Bell className="w-4 h-4 text-blue-600" />
              <span>Alarm Sinyal Deadline Pajak</span>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed">
              Tentukan jarak hari peringatan sebelum batas pelaporan DJP/Internal untuk dimunculkan ke dalam baris banner Alert Dashboard:
            </p>

            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-3 p-3 bg-slate-50 hover:bg-slate-100/50 rounded-xl border border-slate-100 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={alertConfig.h7}
                  onChange={() => handleToggleAlert("h7")}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Sinyal Peringatan H-7 (Mingguan)</span>
                  <span className="text-[11px] text-slate-500">Munculkan pengingat jika sisa waktu menuju deadline mencapai 7 hari</span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 bg-slate-50 hover:bg-slate-100/50 rounded-xl border border-slate-100 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={alertConfig.h3}
                  onChange={() => handleToggleAlert("h3")}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Sinyal Peringatan H-3 (Kritis)</span>
                  <span className="text-[11px] text-slate-500">Munculkan tanda alarm merah saat deadline tersisa 3 hari lagi</span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 bg-slate-50 hover:bg-slate-100/50 rounded-xl border border-slate-100 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={alertConfig.h1}
                  onChange={() => handleToggleAlert("h1")}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Sinyal Peringatan H-1 (Hari Terakhir)</span>
                  <span className="text-[11px] text-slate-500">Gencarkan peringatan pop-up / banner 24 jam sebelum batas waktu pelaporan</span>
                </div>
              </label>
            </div>
          </div>

          {/* Section: Recurring templates listing details */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-800 text-xs font-bold uppercase tracking-wider pb-3 border-b border-slate-100">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Daftar Template Auto-Recurring Bulanan</span>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed">
              Tugas bulanan recurring otomatis dibuat oleh engine TaxDesk disetiap bulan berjalan baru. Berikut daftarnya:
            </p>

            <div className="divide-y divide-slate-100">
              {templateTasks.map((tmp, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800 block">{tmp.name}</span>
                    <span className="text-[10px] text-slate-500">Grup Sasaran: {tmp.group}</span>
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-150">
                    {tmp.period}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Database Backup, Seed Data and App Details */}
        <div className="space-y-6">
          
          {/* Section: Database Backup Export & Clean triggers */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-800 text-xs font-bold uppercase tracking-wider pb-3 border-b border-slate-100">
              <Download className="w-4 h-4 text-blue-600" />
              <span>Ekspor & Kelola Database</span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Unduh salinan cadangan komplit yang berisi {entities.length} data entitas hukum dan {tasks.length} status worksheet tugas ke format JSON:
            </p>

            <button
              onClick={handleExportData}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase rounded-xl transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Backup Database</span>
            </button>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Zona Risiko Tinggi</span>
              
              <button
                onClick={() => {
                  if (confirm("Reset ulang default data? Seluruh 2 PT, 7 OP dan ribuan data tugas saat ini akan ditimpa ulang.")) {
                    onTriggerSeedData();
                  }
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Populasi Ulang Data Default</span>
              </button>

              <button
                onClick={() => {
                  if (confirm("🚨 PERINGATAN: Seluruh database (Tugas + Wajib Pajak) lokal dan session Anda akan dikosongkan permanen. Jalankan?")) {
                    onClearAllLocalData();
                  }
                }}
                className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-red-700 text-xs font-bold uppercase border border-rose-200 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Hapus Bersih Seluruh Data</span>
              </button>
            </div>
          </div>

          {/* Section: About Application info */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-600">Tentang TaxDesk</h4>
            <div className="space-y-1.5 text-xs text-slate-500 leading-relaxed">
              <p>
                <strong>Versi:</strong> 1.0 (Build Stabil)
              </p>
              <p>
                <strong>Tujuan:</strong> Diperuntukkan khusus bagi staf accounting pajak solo (bekerja sendiri) dalam penyetoran SSP, pelaporan SPT bulanan/tahunan secara patuh dan tertata rapi.
              </p>
              <p>
                <strong>Lisensi:</strong> Apache-2.0
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
