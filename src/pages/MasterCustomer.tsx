/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from "react";
import { MasterCustomer } from "../types/repair";
import { Plus, Search, Edit2, Trash2, Building, Mail, Phone, FileText, ChevronRight, X } from "lucide-react";

interface MasterCustomerProps {
  customers: MasterCustomer[];
  onAdd: (data: Omit<MasterCustomer, "id" | "createdAt" | "updatedAt">) => Promise<any>;
  onUpdate: (data: MasterCustomer) => Promise<any>;
  onDelete: (id: string) => Promise<any>;
  onShowToast: (message: string, type: "success" | "error" | "info") => void;
}

export default function MasterCustomerView({
  customers,
  onAdd,
  onUpdate,
  onDelete,
  onShowToast,
}: MasterCustomerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<MasterCustomer | null>(null);

  // Form states
  const [nama, setNama] = useState("");
  const [alamat, setAlamat] = useState("");
  const [kontakPIC, setKontakPIC] = useState("");
  const [teleponPIC, setTeleponPIC] = useState("");
  const [npwp, setNpwp] = useState("");
  const [emailResmi, setEmailResmi] = useState("");
  const [catatanKhusus, setCatatanKhusus] = useState("");

  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setNama("");
    setAlamat("");
    setKontakPIC("");
    setTeleponPIC("");
    setNpwp("");
    setEmailResmi("");
    setCatatanKhusus("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (customer: MasterCustomer) => {
    setEditingCustomer(customer);
    setNama(customer.nama);
    setAlamat(customer.alamat);
    setKontakPIC(customer.kontakPIC);
    setTeleponPIC(customer.teleponPIC);
    setNpwp(customer.npwp);
    setEmailResmi(customer.emailResmi);
    setCatatanKhusus(customer.catatanKhusus);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onShowToast("Nama Customer wajib diisi", "error");
      return;
    }

    try {
      if (editingCustomer) {
        await onUpdate({
          ...editingCustomer,
          nama,
          alamat,
          kontakPIC,
          teleponPIC,
          npwp,
          emailResmi,
          catatanKhusus,
          updatedAt: Date.now(),
        });
        onShowToast("Profil Customer berhasil diperbarui", "success");
      } else {
        await onAdd({
          nama,
          alamat,
          kontakPIC,
          teleponPIC,
          npwp,
          emailResmi,
          catatanKhusus,
        });
        onShowToast("Customer baru berhasil ditambahkan", "success");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      onShowToast(`Gagal menyimpan: ${err.message}`, "error");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Customer "${name}"?`)) {
      try {
        await onDelete(id);
        onShowToast("Customer berhasil dihapus", "info");
      } catch (err: any) {
        onShowToast(`Gagal menghapus Customer: ${err.message}`, "error");
      }
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.kontakPIC.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.npwp.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      {/* Search and Add Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari Customer (nama, PIC, atau NPWP)..."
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
          <span>Tambah Customer</span>
        </button>
      </div>

      {/* Grid List */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold">Tidak Ada Data Customer</p>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery ? "Ubah kata kunci pencarian Anda" : "Silakan daftarkan Customer pertama Anda."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((cust) => (
            <div
              key={cust.id}
              className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden flex flex-col hover:border-slate-300 transition-all group"
            >
              {/* Card Header */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/55 group-hover:bg-slate-50 transition-colors">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                      {cust.nama}
                    </h3>
                    <p className="font-mono text-[10px] text-slate-500">NPWP: {cust.npwp || "-"}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleOpenEdit(cust)}
                      className="p-1 px-2 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition-colors"
                      title="Edit Customer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(cust.id, cust.nama)}
                      className="p-1 px-2 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors"
                      title="Hapus Customer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 space-y-4 text-xs font-medium text-slate-600">
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Kontak & Alamat</span>
                  <div className="flex items-start gap-2">
                    <Building className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="leading-normal">{cust.alamat || "Alamat tidak terisi."}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{cust.emailResmi || "Email tidak terisi."}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-between items-center bg-slate-50/40 -mx-5 -mb-5 p-5">
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">PIC Penanggung Jawab</p>
                    <p className="text-slate-800 font-semibold">{cust.kontakPIC || "Tidak ada PIC"}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    <Phone className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-mono text-[11px]">{cust.teleponPIC || "-"}</span>
                  </div>
                </div>
              </div>

              {cust.catatanKhusus && (
                <div className="px-5 pb-4 bg-slate-50/40 text-[11px] font-medium text-amber-700 border-t border-dashed border-slate-150 flex gap-1.5 items-start">
                  <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                  <span>{cust.catatanKhusus}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Full Sheet Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-slide-up border border-slate-200">
            <div className="flex justify-between items-center px-6 py-4 bg-slate-50 border-b border-slate-150">
              <h2 className="text-sm font-bold text-slate-900">
                {editingCustomer ? "Edit Profil Customer" : "Tambah Customer Baru"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Nama */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Nama Perusahaan / Customer *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PT. Royal Logistik Nusantara"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                />
              </div>

              {/* NPWP */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">NPWP Perusahaan</label>
                <input
                  type="text"
                  placeholder="Contoh: 01.234.567.8-012.000"
                  value={npwp}
                  onChange={(e) => setNpwp(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono font-semibold"
                />
              </div>

              {/* Alamat */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Alamat Lengkap Kantor</label>
                <textarea
                  placeholder="Tuliskan alamat lengkap..."
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Kontak PIC */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Kontak PIC</label>
                  <input
                    type="text"
                    placeholder="Contoh: Ibu Rina Widjaja"
                    value={kontakPIC}
                    onChange={(e) => setKontakPIC(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                  />
                </div>

                {/* Telepon PIC */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">No. Telepon PIC</label>
                  <input
                    type="text"
                    placeholder="Contoh: 0812xxxxxxxx"
                    value={teleponPIC}
                    onChange={(e) => setTeleponPIC(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono font-semibold"
                  />
                </div>
              </div>

              {/* Email Resmi */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Email Resmi Korespondensi</label>
                <input
                  type="email"
                  placeholder="Contoh: info@perusahaan.co.id"
                  value={emailResmi}
                  onChange={(e) => setEmailResmi(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-semibold"
                />
              </div>

              {/* Catatan Khusus */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Catatan Khusus (Internal)</label>
                <textarea
                  placeholder="Catatan tambahan mengenai penagihan atau riwayat customer..."
                  value={catatanKhusus}
                  onChange={(e) => setCatatanKhusus(e.target.value)}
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
                  {editingCustomer ? "Simpan Perubahan" : "Simpan Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
