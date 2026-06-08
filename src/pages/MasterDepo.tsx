/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from "react";
import { MasterDepo, PersyaratanDoc } from "../types/repair";
import { Plus, Search, Edit2, Trash2, Milestone, Mail, Phone, MapPin, Archive, X, List, Trash } from "lucide-react";

interface MasterDepoProps {
  depos: MasterDepo[];
  onAdd: (data: Omit<MasterDepo, "id" | "createdAt" | "updatedAt">) => Promise<any>;
  onUpdate: (data: MasterDepo) => Promise<any>;
  onDelete: (id: string) => Promise<any>;
  onShowToast: (message: string, type: "success" | "error" | "info") => void;
}

export default function MasterDepoView({
  depos,
  onAdd,
  onUpdate,
  onDelete,
  onShowToast,
}: MasterDepoProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepo, setEditingDepo] = useState<MasterDepo | null>(null);

  // Form states
  const [nama, setNama] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [alamat, setAlamat] = useState("");
  const [kontakPIC, setKontakPIC] = useState("");
  const [telepon, setTelepon] = useState("");
  const [email, setEmail] = useState("");
  const [ketentuanKhusus, setKetentuanKhusus] = useState("");
  const [catatan, setCatatan] = useState("");
  const [persyaratanRefund, setPersyaratanRefund] = useState<PersyaratanDoc[]>([]);

  // Sub-items for requirement row builder
  const [newDocNama, setNewDocNama] = useState("");
  const [newDocWajib, setNewDocWajib] = useState(true);

  const handleOpenAdd = () => {
    setEditingDepo(null);
    setNama("");
    setLokasi("Tanjung Priok, Jakarta Utara");
    setAlamat("");
    setKontakPIC("");
    setTelepon("");
    setEmail("");
    setKetentuanKhusus("");
    setCatatan("");
    setPersyaratanRefund([
      { id: "ref-1", namaDokumen: "Kuitansi Pengembalian Jaminan Asli", wajib: true },
      { id: "ref-2", namaDokumen: "Persetujuan Waive Pelayaran (PDF/Email)", wajib: true },
      { id: "ref-3", namaDokumen: "Invoice Final Depo", wajib: true },
      { id: "ref-4", namaDokumen: "Surat Kuasa Refund", wajib: true },
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (depo: MasterDepo) => {
    setEditingDepo(depo);
    setNama(depo.nama);
    setLokasi(depo.lokasi);
    setAlamat(depo.alamat);
    setKontakPIC(depo.kontakPIC);
    setTelepon(depo.telepon);
    setEmail(depo.email);
    setKetentuanKhusus(depo.ketentuanKhusus);
    setCatatan(depo.catatan);
    setPersyaratanRefund(depo.persyaratanRefund || []);
    setIsModalOpen(true);
  };

  const handleAddRequirement = () => {
    if (!newDocNama.trim()) return;
    const newDoc: PersyaratanDoc = {
      id: `ref-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      namaDokumen: newDocNama.trim(),
      wajib: newDocWajib,
    };
    setPersyaratanRefund([...persyaratanRefund, newDoc]);
    setNewDocNama("");
  };

  const handleRemoveRequirement = (id: string) => {
    setPersyaratanRefund(persyaratanRefund.filter((req) => req.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onShowToast("Nama Depo wajib diisi", "error");
      return;
    }

    try {
      if (editingDepo) {
        await onUpdate({
          ...editingDepo,
          nama,
          lokasi,
          alamat,
          kontakPIC,
          telepon,
          email,
          ketentuanKhusus,
          catatan,
          persyaratanRefund,
          updatedAt: Date.now(),
        });
        onShowToast("Konfigurasi Depo berhasil diperbarui", "success");
      } else {
        await onAdd({
          nama,
          lokasi,
          alamat,
          kontakPIC,
          telepon,
          email,
          ketentuanKhusus,
          catatan,
          persyaratanRefund,
        });
        onShowToast("Depo baru berhasil ditambahkan", "success");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      onShowToast(`Gagal menyimpan: ${err.message}`, "error");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Depo "${name}"?`)) {
      try {
        await onDelete(id);
        onShowToast("Depo berhasil dihapus", "info");
      } catch (err: any) {
        onShowToast(`Gagal menghapus Depo: ${err.message}`, "error");
      }
    }
  };

  const filteredDepos = depos.filter(
    (d) =>
      d.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.lokasi.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header operations */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari Depo (nama atau lokasi)..."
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
          <span>Tambah Depo</span>
        </button>
      </div>

      {/* Grid */}
      {filteredDepos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          <Archive className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold">Tidak Ada Data Depo</p>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery ? "Ubah kata kunci pencarian Anda" : "Silakan daftarkan Depo kontainer pertama."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDepos.map((depo) => (
            <div
              key={depo.id}
              className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden flex flex-col hover:border-slate-300 transition-all group"
            >
              {/* Card Header */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/55 group-hover:bg-slate-50 transition-colors">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                      {depo.nama}
                    </h3>
                    <div className="flex items-center gap-1 text-[10px] uppercase font-extrabold text-blue-600">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{depo.lokasi || "Lokasi tidak dispesifikasi"}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleOpenEdit(depo)}
                      className="p-1 px-2 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(depo.id, depo.nama)}
                      className="p-1 px-2 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 space-y-4 text-xs font-medium text-slate-600">
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Kotak Hubung Depo</span>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{depo.email || "Email tidak terisi."}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-mono text-slate-700">{depo.telepon || "No. Telepon tidak terisi."}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Syarat Refund ({depo.persyaratanRefund?.length || 0})</span>
                  <div className="space-y-1 max-h-[100px] overflow-y-auto border border-slate-100 p-2 rounded-xl bg-slate-50/40">
                    {depo.persyaratanRefund && depo.persyaratanRefund.length > 0 ? (
                      depo.persyaratanRefund.map((req) => (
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

                {depo.ketentuanKhusus && (
                  <div className="p-3 bg-blue-50/40 border border-blue-150 rounded-xl text-[11px] text-blue-800 flex gap-1.5 items-start">
                    <Milestone className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-500" />
                    <span>{depo.ketentuanKhusus}</span>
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
                {editingDepo ? "Edit Profil Depo" : "Tambah Depo Baru"}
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
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Nama Depo *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Depo Tanjung Priok Logistik"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Lokasi Ringkas</label>
                  <input
                    type="text"
                    placeholder="Contoh: Tanjung Priok, Jakarta"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Kontak PIC Depo</label>
                  <input
                    type="text"
                    placeholder="Contoh: Bapak Anton Santosa"
                    value={kontakPIC}
                    onChange={(e) => setKontakPIC(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Alamat Fisik Depo</label>
                <textarea
                  placeholder="Tuliskan alamat depo lengkap..."
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">No. Telepon Depo</label>
                  <input
                    type="text"
                    placeholder="Contoh: 021-xxxxxxxx"
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Email Korespondensi Depo</label>
                  <input
                    type="email"
                    placeholder="Contoh: repair.admin@depopriok.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Requirement refund lists builder */}
              <div className="space-y-2 border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1">
                  <List className="w-3.5 h-3.5" />
                  <span>Kebutuhan Syarat Pengajuan Refund ({persyaratanRefund.length})</span>
                </span>

                <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                  {persyaratanRefund.map((req) => (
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

                <div className="flex gap-2 items-center pt-2 border-t border-slate-200">
                  <input
                    type="text"
                    placeholder="Nama syarat dokumen baru..."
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
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Ketentuan Khusus Refund</label>
                <textarea
                  placeholder="Contoh: Refund diproses 14 hari kerja sesudah berkas fisik tuntas divalidasi..."
                  value={ketentuanKhusus}
                  onChange={(e) => setKetentuanKhusus(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Catatan Tambahan</label>
                <textarea
                  placeholder="Catatan tambahan depo..."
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
                  {editingDepo ? "Simpan Perubahan" : "Simpan Depo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
