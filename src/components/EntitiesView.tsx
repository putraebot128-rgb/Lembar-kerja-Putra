/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Entity } from "../types";
import { Plus, Edit2, Trash2, Building2, User, Search, X } from "lucide-react";

interface EntitiesViewProps {
  entities: Entity[];
  onAddEntity: (entity: Omit<Entity, "id" | "createdAt">) => void;
  onUpdateEntity: (entity: Entity) => void;
  onDeleteEntity: (id: string) => void;
}

export default function EntitiesView({
  entities,
  onAddEntity,
  onUpdateEntity,
  onDeleteEntity,
}: EntitiesViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "PT" | "OP">("ALL");
  
  // Modal / Form state
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [editingEntity, setEditingEntity] = useState<Entity | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [type, setType] = useState<"PT" | "OP">("PT");
  const [npwp, setNpwp] = useState("");
  const [keterangan, setKeterangan] = useState("");

  const handleOpenAdd = () => {
    setEditingEntity(null);
    setName("");
    setType("PT");
    setNpwp("");
    setKeterangan("");
    setIsOpenForm(true);
  };

  const handleOpenEdit = (entity: Entity) => {
    setEditingEntity(entity);
    setName(entity.name);
    setType(entity.type);
    setNpwp(entity.npwp);
    setKeterangan(entity.keterangan);
    setIsOpenForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingEntity) {
      onUpdateEntity({
        ...editingEntity,
        name,
        type,
        npwp,
        keterangan,
      });
    } else {
      onAddEntity({
        name,
        type,
        npwp,
        keterangan,
      });
    }
    setIsOpenForm(false);
  };

  const filteredEntities = entities.filter((ent) => {
    const matchesSearch =
      ent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ent.npwp.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ent.keterangan.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "ALL" || ent.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Manajemen Wajib Pajak (Entitas)</h2>
          <p className="text-xs text-slate-500 mt-0.5">Kelola data dasar hukum dan NPWP untuk PT dan Orang Pribadi (OP)</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Entitas</span>
        </button>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
        {/* Type selector */}
        <div className="flex bg-slate-100 p-1 rounded-lg w-full sm:w-auto">
          <button
            onClick={() => setFilterType("ALL")}
            className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
              filterType === "ALL" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Semua ({entities.length})
          </button>
          <button
            onClick={() => setFilterType("PT")}
            className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
              filterType === "PT" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Perseroan Terbatas ({entities.filter((e) => e.type === "PT").length})
          </button>
          <button
            onClick={() => setFilterType("OP")}
            className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
              filterType === "OP" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Orang Pribadi ({entities.filter((e) => e.type === "OP").length})
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama, NPWP, atau ket..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs font-medium pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
          />
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEntities.length === 0 ? (
          <div className="col-span-full bg-white border border-slate-200/80 p-12 text-center rounded-2xl text-slate-500">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">Tidak ada Wajib Pajak ditemukan</p>
            <p className="text-xs text-slate-400 mt-1">Coba gunakan kata kunci pencarian atau jenis filter lainnya.</p>
          </div>
        ) : (
          filteredEntities.map((ent) => {
            const isPT = ent.type === "PT";
            return (
              <div
                key={ent.id}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-blue-200 hover:shadow-xs transition-all relative group"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${isPT ? "bg-blue-50 text-blue-700 border border-blue-100" : "bg-teal-50 text-teal-700 border border-teal-100"}`}>
                      {isPT ? "Perseroan Terbatas" : "Orang Pribadi (OP)"}
                    </span>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleOpenEdit(ent)}
                        className="p-1 text-slate-400 hover:text-blue-600 hover:bg-slate-50 rounded transition-colors"
                        title="Ubah Entitas"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Hapus entitas "${ent.name}"? Semua rujukan tugas akan terpengaruh.`)) {
                            onDeleteEntity(ent.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-50 rounded transition-colors"
                        title="Hapus Entitas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
                    {ent.name}
                  </h3>
                  <div className="mt-2 space-y-1.5 font-sans">
                    <div className="text-xs text-slate-500">
                      <strong className="text-slate-700 font-semibold block">NPWP / Registrasi:</strong>
                      <span className="font-mono tracking-wider">{ent.npwp || "Belum Terdaftar"}</span>
                    </div>
                    {ent.keterangan && (
                      <p className="text-xs text-slate-500 italic mt-2 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                        "{ent.keterangan}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Ditambahkan:</span>
                  <span>{new Date(ent.createdAt).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Form Dialog Modal */}
      {isOpenForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden relative animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">
                {editingEntity ? "Edit Wajib Pajak" : "Tambah Wajib Pajak Baru"}
              </h3>
              <button
                onClick={() => setIsOpenForm(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-150 p-1 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama Entitas / WP *</label>
                <input
                  type="text"
                  required
                  placeholder='e.g. PT Maju Sentosa atau Budi Santoso'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Jenis Layanan WP *</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as "PT" | "OP")}
                  className="w-full text-xs font-medium px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
                >
                  <option value="PT">PT (Badan Usaha)</option>
                  <option value="OP">OP (Orang Pribadi)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nomor Pokok Wajib Pajak (NPWP)</label>
                <input
                  type="text"
                  placeholder="e.g. 01.234.567.8-012.000"
                  value={npwp}
                  onChange={(e) => setNpwp(e.target.value)}
                  className="w-full text-xs font-mono font-medium px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800 placeholder:font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Keterangan / Sektor Bisnis</label>
                <textarea
                  rows={3}
                  placeholder="Keterangan tambahan atau kepatuhan pajak khusus..."
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsOpenForm(false)}
                  className="px-4 py-2 border border-slate-200 hover:border-slate-350 bg-white text-slate-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  {editingEntity ? "Simpan Perubahan" : "Simpan Entitas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
