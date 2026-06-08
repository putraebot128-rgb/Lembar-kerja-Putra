/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from "react";
import { MasterPelayaran, PersyaratanDoc } from "../types/repair";
import { Plus, Search, Edit2, Trash2, ShieldAlert, Mail, Globe, Calendar, CheckSquare, X, List, Trash } from "lucide-react";

interface MasterPelayaranProps {
  pelayarans: MasterPelayaran[];
  onAdd: (data: Omit<MasterPelayaran, "id" | "createdAt" | "updatedAt">) => Promise<any>;
  onUpdate: (data: MasterPelayaran) => Promise<any>;
  onDelete: (id: string) => Promise<any>;
  onShowToast: (message: string, type: "success" | "error" | "info") => void;
}

export default function MasterPelayaranView({
  pelayarans,
  onAdd,
  onUpdate,
  onDelete,
  onShowToast,
}: MasterPelayaranProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPelayaran, setEditingPelayaran] = useState<MasterPelayaran | null>(null);

  // Form states
  const [nama, setNama] = useState("");
  const [kontakPIC, setKontakPIC] = useState("");
  const [emailPengajuanWaive, setEmailPengajuanWaive] = useState("");
  const [batasWaktuPengajuan, setBatasWaktuPengajuan] = useState(7);
  const [metodePengajuan, setMetodePengajuan] = useState<"online" | "offline" | "keduanya">("online");
  const [portalOnline, setPortalOnline] = useState("");
  const [ketentuanKhusus, setKetentuanKhusus] = useState("");
  const [catatan, setCatatan] = useState("");
  const [persyaratanDokumen, setPersyaratanDokumen] = useState<PersyaratanDoc[]>([]);

  // Local helper states for adding requirements in the form
  const [newDocNama, setNewDocNama] = useState("");
  const [newDocWajib, setNewDocWajib] = useState(true);

  const handleOpenAdd = () => {
    setEditingPelayaran(null);
    setNama("");
    setKontakPIC("");
    setEmailPengajuanWaive("");
    setBatasWaktuPengajuan(7);
    setMetodePengajuan("online");
    setPortalOnline("");
    setKetentuanKhusus("");
    setCatatan("");
    setPersyaratanDokumen([
      { id: "req-1", namaDokumen: "Invoice Repair Asli", wajib: true },
      { id: "req-2", namaDokumen: "EIR (Equipment Interchange Receipt)", wajib: true },
      { id: "req-3", namaDokumen: "Foto Kerusakan Kontainer", wajib: true },
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (pel: MasterPelayaran) => {
    setEditingPelayaran(pel);
    setNama(pel.nama);
    setKontakPIC(pel.kontakPIC);
    setEmailPengajuanWaive(pel.emailPengajuanWaive);
    setBatasWaktuPengajuan(pel.batasWaktuPengajuan);
    setMetodePengajuan(pel.metodePengajuan);
    setPortalOnline(pel.portalOnline || "");
    setKetentuanKhusus(pel.ketentuanKhusus);
    setCatatan(pel.catatan);
    setPersyaratanDokumen(pel.persyaratanDokumen || []);
    setIsModalOpen(true);
  };

  const handleAddRequirement = () => {
    if (!newDocNama.trim()) return;
    const newDoc: PersyaratanDoc = {
      id: `req-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      namaDokumen: newDocNama.trim(),
      wajib: newDocWajib,
    };
    setPersyaratanDokumen([...persyaratanDokumen, newDoc]);
    setNewDocNama("");
  };

  const handleRemoveRequirement = (id: string) => {
    setPersyaratanDokumen(persyaratanDokumen.filter((req) => req.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onShowToast("Nama Pelayaran wajib diisi", "error");
      return;
    }

    try {
      if (editingPelayaran) {
        await onUpdate({
          ...editingPelayaran,
          nama,
          kontakPIC,
          emailPengajuanWaive,
          batasWaktuPengajuan: Number(batasWaktuPengajuan),
          metodePengajuan,
          portalOnline,
          ketentuanKhusus,
          catatan,
          persyaratanDokumen,
          updatedAt: Date.now(),
        });
        onShowToast("Konfigurasi Pelayaran berhasil diperbarui", "success");
      } else {
        await onAdd({
          nama,
          kontakPIC,
          emailPengajuanWaive,
          batasWaktuPengajuan: Number(batasWaktuPengajuan),
          metodePengajuan,
          portalOnline,
          ketentuanKhusus,
          catatan,
          persyaratanDokumen,
        });
        onShowToast("Pelayaran baru berhasil ditambahkan", "success");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      onShowToast(`Gagal menyimpan: ${err.message}`, "error");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Pelayaran "${name}"?`)) {
      try {
        await onDelete(id);
        onShowToast("Pelayaran berhasil dihapus", "info");
      } catch (err: any) {
        onShowToast(`Gagal menghapus Pelayaran: ${err.message}`, "error");
      }
    }
  };

  const filteredPelayarans = pelayarans.filter(
    (p) =>
      p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.emailPengajuanWaive.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari Pelayaran (nama atau email)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-xs font-medium placeholder-slate-400 bg-slate-50 focus:bg-white text-slate-800 transition-colors"
          />
        </div>
        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pelayaran</span>
        </button>
      </div>

      {/* Grid */}
      {filteredPelayarans.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          <Globe className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold">Tidak Ada Data Pelayaran</p>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery ? "Ubah kata kunci pencarian Anda" : "Silakan daftarkan operator Pelayaran pertama."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPelayarans.map((pel) => (
            <div
              key={pel.id}
              className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden flex flex-col hover:border-slate-300 transition-all group"
            >
              {/* Card Header */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/55 group-hover:bg-slate-50 transition-colors">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                      {pel.nama}
                    </h3>
                    <div className="flex gap-2 mt-1">
                      <span className="text-[9px] font-extrabold uppercase bg-sky-50 text-sky-700 px-2 py-0.5 rounded border border-sky-200">
                        SLA Waive: {pel.batasWaktuPengajuan} Hari
                      </span>
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border ${
                        pel.metodePengajuan === "online"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : pel.metodePengajuan === "offline"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }`}>
                        {pel.metodePengajuan}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleOpenEdit(pel)}
                      className="p-1 px-2 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(pel.id, pel.nama)}
                      className="p-1 px-2 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 space-y-4 text-xs font-medium text-slate-600">
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Metode Kontak waive</span>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-700">{pel.emailPengajuanWaive || "-"}</span>
                  </div>
                  {pel.portalOnline && (
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                      <a
                        href={pel.portalOnline}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline truncate"
                      >
                        {pel.portalOnline}
                      </a>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Persyaratan Dokumen ({pel.persyaratanDokumen?.length || 0})</span>
                  <div className="space-y-1 max-h-[100px] overflow-y-auto border border-slate-100 p-2 rounded-xl bg-slate-50/40">
                    {pel.persyaratanDokumen && pel.persyaratanDokumen.length > 0 ? (
                      pel.persyaratanDokumen.map((req) => (
                        <div key={req.id} className="flex justify-between text-[11px] font-medium text-slate-600">
                          <span>• {req.namaDokumen}</span>
                          {req.wajib ? (
                            <span className="text-[9px] font-extrabold text-red-500 uppercase">Wajib</span>
                          ) : (
                            <span className="text-[9px] font-bold text-slate-400">Opsional</span>
                          )}
                        </div>
                      ))
                    ) : (
                      <span className="text-[11px] text-slate-400">Belum diatur.</span>
                    )}
                  </div>
                </div>

                {pel.ketentuanKhusus && (
                  <div className="p-3 bg-amber-50/40 border border-dashed border-amber-250 rounded-xl text-[11px] text-amber-800 flex gap-1.5 items-start">
                    <CheckSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                    <span>{pel.ketentuanKhusus}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Save Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-slide-up border border-slate-200">
            <div className="flex justify-between items-center px-6 py-4 bg-slate-50 border-b border-slate-150">
              <h2 className="text-sm font-bold text-slate-900">
                {editingPelayaran ? "Edit Profil Pelayaran" : "Tambah Operator Pelayaran"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Nama Agen Pelayaran *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Evergreen Shipping Line"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">PIC CS Pelayaran</label>
                  <input
                    type="text"
                    placeholder="Contoh: Pak Anton"
                    value={kontakPIC}
                    onChange={(e) => setKontakPIC(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">SLA Waive (Hari sejak Invoice)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    placeholder="Contoh: 7"
                    value={batasWaktuPengajuan}
                    onChange={(e) => setBatasWaktuPengajuan(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Email Pengajuan Waive</label>
                <input
                  type="email"
                  placeholder="Contoh: waive.repair@evergreen-line.id"
                  value={emailPengajuanWaive}
                  onChange={(e) => setEmailPengajuanWaive(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Metode Pengajuan</label>
                  <select
                    value={metodePengajuan}
                    onChange={(e) => setMetodePengajuan(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold bg-white"
                  >
                    <option value="online">Online Portal</option>
                    <option value="offline">Sila Antre / Offline</option>
                    <option value="keduanya">Keduanya (Portal + Manual)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Portal URL (Online)</label>
                  <input
                    type="url"
                    disabled={metodePengajuan === "offline"}
                    placeholder="Contoh: https://evergreen.com/portal"
                    value={portalOnline}
                    onChange={(e) => setPortalOnline(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Requirement builder */}
              <div className="space-y-2 border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1">
                  <List className="w-3.5 h-3.5" />
                  <span>Kelola Persyaratan Dokumen ({persyaratanDokumen.length})</span>
                </span>

                {/* Requirements list */}
                <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                  {persyaratanDokumen.map((req) => (
                    <div key={req.id} className="flex justify-between items-center text-xs font-semibold bg-white p-2 rounded-lg border border-slate-150">
                      <span>• {req.namaDokumen}</span>
                      <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-extrabold ${req.wajib ? 'text-red-500' : 'text-slate-400'}`}>
                          {req.wajib ? "Wajib" : "Opsional"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRequirement(req.id)}
                          className="text-slate-400 hover:text-red-600 transition-colors"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add requirement inline row */}
                <div className="flex gap-2 items-center pt-2 border-t border-slate-200">
                  <input
                    type="text"
                    placeholder="Nama dokumen baru..."
                    value={newDocNama}
                    onChange={(e) => setNewDocNama(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold bg-white"
                  />
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newDocWajib}
                      onChange={(e) => setNewDocWajib(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>Wajib</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddRequirement}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 border text-white rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer"
                  >
                    Tambah
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Ketentuan Khusus Waive</label>
                <textarea
                  placeholder="Contoh: Lampirkan bukti booking jika waive diajukan sesudah clearance..."
                  value={ketentuanKhusus}
                  onChange={(e) => setKetentuanKhusus(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Catatan Tambahan</label>
                <textarea
                  placeholder="Catatan tambahan..."
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-lg text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
                >
                  {editingPelayaran ? "Simpan Perubahan" : "Simpan Pelayaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
