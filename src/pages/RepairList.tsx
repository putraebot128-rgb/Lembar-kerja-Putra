/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from "react";
import { RepairCase, MasterCustomer, MasterPelayaran, MasterDepo } from "../types/repair";
import { formatRupiah, formatLocalDate } from "../utils/repairHelpers";
import RepairStatusBadge from "../components/repair/RepairStatusBadge";
import {
  Plus,
  Search,
  SlidersHorizontal,
  FolderOpen,
  ArrowRight,
  TrendingUp,
  Clock,
  Sparkles,
  RefreshCw,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Calendar,
  Layers,
  MapPin,
  Ship,
  User,
  Info
} from "lucide-react";
import MasterCustomerView from "./MasterCustomer";
import MasterPelayaranView from "./MasterPelayaran";
import MasterDepoView from "./MasterDepo";

interface RepairListProps {
  cases: RepairCase[];
  customers: MasterCustomer[];
  pelayarans: MasterPelayaran[];
  depos: MasterDepo[];
  onSelectCase: (caseId: string) => void;
  onAddCase: () => void;
  onShowToast: (msg: string, type: "success" | "error" | "info") => void;

  // Master update handlers passed down
  onAddCustomer: (data: Omit<MasterCustomer, "id" | "createdAt" | "updatedAt">) => Promise<any>;
  onUpdateCustomer: (data: MasterCustomer) => Promise<any>;
  onDeleteCustomer: (id: string) => Promise<any>;

  onAddPelayaran: (data: Omit<MasterPelayaran, "id" | "createdAt" | "updatedAt">) => Promise<any>;
  onUpdatePelayaran: (data: MasterPelayaran) => Promise<any>;
  onDeletePelayaran: (id: string) => Promise<any>;

  onAddDepo: (data: Omit<MasterDepo, "id" | "createdAt" | "updatedAt">) => Promise<any>;
  onUpdateDepo: (data: MasterDepo) => Promise<any>;
  onDeleteDepo: (id: string) => Promise<any>;
}

export default function RepairList({
  cases,
  customers,
  pelayarans,
  depos,
  onSelectCase,
  onAddCase,
  onShowToast,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddPelayaran,
  onUpdatePelayaran,
  onDeletePelayaran,
  onAddDepo,
  onUpdateDepo,
  onDeleteDepo,
}: RepairListProps) {
  // Navigation Tabs (Kasus Repair vs. Masters)
  const [activeTab, setActiveTab] = useState<"kasus" | "customer" | "pelayaran" | "depo">("kasus");

  // Query states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [pelayaranFilter, setPelayaranFilter] = useState("");

  // Expandable Row State (stores map of expanded case IDs)
  const [expandedCaseIds, setExpandedCaseIds] = useState<Record<string, boolean>>({});

  // AI assessment state
  const [aiReport, setAiReport] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  // Toggle Filters Visibility
  const [showFilters, setShowFilters] = useState(false);

  // Toggle Expand all
  const toggleExpandCase = (caseId: string) => {
    setExpandedCaseIds((prev) => ({
      ...prev,
      [caseId]: !prev[caseId],
    }));
  };

  // Safe entity lookup helpers
  const getCustomerName = (id: string) => {
    const cust = customers.find((c) => c.id === id);
    return cust ? cust.nama : "Customer Umum";
  };

  const getPelayaranName = (id: string) => {
    const pel = pelayarans.find((p) => p.id === id);
    return pel ? pel.nama : "Pelayaran Umum";
  };

  const getDepoName = (id: string) => {
    const dp = depos.find((d) => d.id === id);
    return dp ? dp.nama : "Depo Umum";
  };

  // Helper to calculate grand total invoice for a case
  const calculateCaseGrandTotal = (kasus: RepairCase) => {
    return kasus.kontainers.reduce((acc, curr) => acc + (curr.totalInvoice || 0), 0);
  };

  // Filter logic
  const filteredCases = cases.filter((c) => {
    const custName = getCustomerName(c.customerId).toLowerCase();
    const pelName = getPelayaranName(c.pelayaranId).toLowerCase();
    const depoName = getDepoName(c.depoId).toLowerCase();

    const matchesSearch =
      c.nomorBL.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.nomorAju.toLowerCase().includes(searchQuery.toLowerCase()) ||
      custName.includes(searchQuery.toLowerCase()) ||
      pelName.includes(searchQuery.toLowerCase()) ||
      depoName.includes(searchQuery.toLowerCase()) ||
      c.kontainers.some((k) =>
        k.nomorKontainer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        k.nomorInvoice.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesStatus = statusFilter ? c.statusKasus === statusFilter : true;
    const matchesCustomer = customerFilter ? c.customerId === customerFilter : true;
    const matchesPelayaran = pelayaranFilter ? c.pelayaranId === pelayaranFilter : true;

    return matchesSearch && matchesStatus && matchesCustomer && matchesPelayaran;
  });

  // KPI Calculations based on real schema
  const totalKasus = cases.length;
  const kasusAktif = cases.filter((c) => c.statusKasus !== "selesai").length;
  const menungguPelayaran = cases.filter((c) => c.statusKasus === "menunggu_jawaban_pelayaran").length;
  const menungguDepo = cases.filter((c) => c.statusKasus === "menunggu_invoice_depo").length;
  const selesaiCount = cases.filter((c) => c.statusKasus === "selesai").length;

  // Run AI analysis utilizing Gemini
  const runAiAnalysis = async () => {
    if (cases.length === 0) {
      onShowToast("Belum ada data kasus repair untuk dianalisis.", "info");
      return;
    }
    setAnalyzing(true);
    setAiReport("");

    try {
      // Map cases with fully expanded names for cleaner Gemini interpretation
      const enrichedCases = cases.map((c) => ({
        ...c,
        namaCustomer: getCustomerName(c.customerId),
        namaPelayaran: getPelayaranName(c.pelayaranId),
        namaDepo: getDepoName(c.depoId),
        totalBiaya: calculateCaseGrandTotal(c),
      }));

      const response = await fetch("/api/gemini/analyze_repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repairCases: enrichedCases,
          currentDate: "2026-06-07",
        }),
      });

      const result = await response.json();
      if (response.ok) {
        setAiReport(result.analysis);
        onShowToast("Rencana Aksi AI berhasil dibuat!", "success");
      } else {
        throw new Error(result.error || "Gagal mendapatkan respon AI.");
      }
    } catch (err: any) {
      console.error(err);
      setAiReport(`⚠️ *Gagal menjalankan Analisis AI.*\n\nMohon pastikan GEMINI_API_KEY telah dimasukkan ke dalam konfigurasi panel Secrets.\n\nDetail: ${err.message}`);
      onShowToast("Gagal melakukan analisis kasus", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div id="repair-module-root" className="space-y-6">
      {/* Tab Navigators */}
      <div className="flex border-b border-slate-200 bg-white p-2 rounded-2xl border shadow-sm flex-wrap gap-1">
        <button
          onClick={() => setActiveTab("kasus")}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "kasus"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          <span>Daftar Kasus Repair</span>
        </button>
        <button
          onClick={() => setActiveTab("customer")}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "customer"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Master Customer</span>
        </button>
        <button
          onClick={() => setActiveTab("pelayaran")}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "pelayaran"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
          }`}
        >
          <Ship className="w-4 h-4" />
          <span>Master Pelayaran</span>
        </button>
        <button
          onClick={() => setActiveTab("depo")}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "depo"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Master Depo</span>
        </button>
      </div>

      {/* Render Active view */}
      {activeTab === "customer" && (
        <MasterCustomerView
          customers={customers}
          onAdd={onAddCustomer}
          onUpdate={onUpdateCustomer}
          onDelete={onDeleteCustomer}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "pelayaran" && (
        <MasterPelayaranView
          pelayarans={pelayarans}
          onAdd={onAddPelayaran}
          onUpdate={onUpdatePelayaran}
          onDelete={onDeletePelayaran}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "depo" && (
        <MasterDepoView
          depos={depos}
          onAdd={onAddDepo}
          onUpdate={onUpdateDepo}
          onDelete={onDeleteDepo}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "kasus" && (
        <div className="space-y-6 animate-fade-in">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-sm font-bold font-sans text-slate-900 uppercase tracking-tight flex items-center gap-2">
                📦 Logistik & Penanganan Repair Kontainer
              </h1>
              <p className="text-xs text-slate-500">Kelola proses waiving biaya perbaikan kontainer dan refund Depo secara otomatis.</p>
            </div>
            <button
              onClick={onAddCase}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Kasus Repair Baru</span>
            </button>
          </div>

          {/* KPI STATS DECK */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kasus Aktif</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-extrabold font-mono text-slate-850">{kasusAktif}</span>
                <span className="text-[9px] font-semibold text-slate-400">dr {totalKasus} total</span>
              </div>
              <span className="text-[9px] text-slate-400 mt-1">Proses waiving/refund berjalan</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Menunggu Pelayaran</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-extrabold font-mono text-amber-600">{menungguPelayaran}</span>
                <Clock className="w-4 h-4 text-amber-500 shrink-0" />
              </div>
              <span className="text-[9px] text-slate-400 mt-1">Kasus dalam antrean banding waive</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Menunggu Depo</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-extrabold font-mono text-purple-600">{menungguDepo}</span>
                <FolderOpen className="w-4 h-4 text-purple-500 shrink-0" />
              </div>
              <span className="text-[9px] text-slate-400 mt-1">Klaim refund dikirim / menunggu kuitansi</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Selesai Ditutup</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-extrabold font-mono text-emerald-600">{selesaiCount}</span>
                <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
              <span className="text-[9px] text-slate-400 mt-1">Proses repair ditutup tuntas</span>
            </div>
          </div>

          {/* FILTER & SEARCH BAR */}
          <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-4 space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nomor Aju, BL, kontainer, customer, pelayaran..."
                  className="w-full text-xs pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-400 text-slate-700"
                />
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  showFilters || statusFilter || customerFilter || pelayaranFilter
                    ? "bg-blue-50 text-blue-600 border-blue-200"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filter Transaksi</span>
              </button>
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-100 pt-3 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status Kasus</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Semua Status</option>
                    <option value="invoice_diterima">Invoice Diterima</option>
                    <option value="dokumen_dikumpulkan">Dokumen Dikumpulkan</option>
                    <option value="waive_diajukan">Waive Diajukan</option>
                    <option value="menunggu_jawaban_pelayaran">Menunggu CS Pelayaran</option>
                    <option value="jawaban_diterima">Jawaban Diterima</option>
                    <option value="refund_diajukan">Refund Diajukan Depo</option>
                    <option value="menunggu_invoice_depo">Menunggu Invoice Depo</option>
                    <option value="invoice_depo_diterima">Invoice Depo Diterima</option>
                    <option value="siap_diteruskan_penagihan">Siap Penagihan</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Customer</label>
                  <select
                    value={customerFilter}
                    onChange={(e) => setCustomerFilter(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Semua Customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pelayaran</label>
                  <select
                    value={pelayaranFilter}
                    onChange={(e) => setPelayaranFilter(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Semua Pelayaran</option>
                    {pelayarans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* TABLE */}
          <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/20">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Sajian Transaksi Terfilter ({filteredCases.length})
              </h2>
            </div>

            {filteredCases.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <FolderOpen className="w-10 h-10 text-slate-200 mx-auto" />
                <p className="text-xs font-bold text-slate-600">Tidak ada kasus yang terdaftar</p>
                <p className="text-[10px]">Silakan daftarkan kasus repair baru menggunakan tombol di atas.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse table-auto">
                  <thead>
                    <tr className="bg-slate-50/55 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-200">
                      <th className="py-3 px-5 w-8"></th>
                      <th className="py-3 px-4">No. Aju & BL</th>
                      <th className="py-3 px-4">Hubungan Arah</th>
                      <th className="py-3 px-4">Box</th>
                      <th className="py-3 px-4 text-right">Biaya Repair</th>
                      <th className="py-3 px-4 text-center">Status Sesi</th>
                      <th className="py-3 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCases.map((kasus) => {
                      const isExpanded = !!expandedCaseIds[kasus.id];
                      return (
                        <React.Fragment key={kasus.id}>
                          <tr className="hover:bg-slate-100/30 transition-colors text-xs text-slate-600 align-middle">
                            <td className="py-4 px-5 text-center">
                              <button
                                onClick={() => toggleExpandCase(kasus.id)}
                                className="p-1 hover:bg-slate-200 rounded text-slate-500 transition-colors"
                              >
                                {isExpanded ? <ChevronUp className="w-4 h-4 text-blue-600" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                              </button>
                            </td>
                            <td className="py-4 px-4 font-medium">
                              <div className="font-bold text-slate-800 leading-tight">Aju: {kasus.nomorAju || "-"}</div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">BL: {kasus.nomorBL || "-"}</div>
                            </td>
                            <td className="py-4 px-4">
                              <p className="font-semibold text-slate-800 truncate max-w-[170px]">{getCustomerName(kasus.customerId)}</p>
                              <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <Ship className="w-3 h-3 text-slate-400" />
                                <span>{getPelayaranName(kasus.pelayaranId)} ({getDepoName(kasus.depoId)})</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <span className="inline-flex py-0.5 px-2 bg-purple-50 text-purple-700 font-extrabold text-[9px] border border-purple-200 rounded-lg">
                                {kasus.kontainers?.length || 0} Box
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right font-bold text-slate-800 font-mono">
                              {formatRupiah(calculateCaseGrandTotal(kasus))}
                            </td>
                            <td className="py-4 px-4 text-center">
                              <RepairStatusBadge status={kasus.statusKasus} />
                            </td>
                            <td className="py-4 px-5 text-right">
                              <button
                                onClick={() => onSelectCase(kasus.id)}
                                className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-100 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                              >
                                <span>Proses Berkas</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>

                          {/* EXPANDABLE ROW CONTENT */}
                          {isExpanded && (
                            <tr>
                              <td colSpan={7} className="p-0 bg-slate-50/50">
                                <div className="border-t border-b border-dashed border-slate-200 px-8 py-5 space-y-4 animate-slide-down">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="space-y-1 text-xs">
                                      <span className="font-bold text-[10px] uppercase text-slate-400">Pilar Transaksi</span>
                                      <p className="font-semibold text-slate-800">Customer: <span className="font-bold text-blue-600">{getCustomerName(kasus.customerId)}</span></p>
                                      <p className="font-semibold text-slate-700">Pelayaran: {getPelayaranName(kasus.pelayaranId)}</p>
                                      <p className="font-semibold text-slate-700">Lokasi Depo: {getDepoName(kasus.depoId)}</p>
                                    </div>
                                    <div className="space-y-1 text-xs font-mono">
                                      <span className="font-bold text-[10px] uppercase text-slate-500 font-sans">Detail Aju & BL</span>
                                      <p>Nomor Aju: {kasus.nomorAju || "-"}</p>
                                      <p>Nomor BL  : {kasus.nomorBL || "-"}</p>
                                      <p className="text-slate-400 text-[10px]">Terbit: {formatLocalDate(kasus.createdAt)}</p>
                                    </div>
                                    <div className="space-y-1 text-xs">
                                      <span className="font-bold text-[10px] uppercase text-slate-500">Progress Waive/Refund</span>
                                      <div className="space-y-1">
                                        <p className="font-semibold flex items-center gap-1.5">
                                          <span className={`w-1.5 h-1.5 rounded-full ${kasus.tanggalPengajuanWaive ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                                          <span>Pengajuan Waive: {kasus.tanggalPengajuanWaive ? formatLocalDate(kasus.tanggalPengajuanWaive) : "Belum Diajukan"}</span>
                                        </p>
                                        <p className="font-semibold flex items-center gap-1.5">
                                          <span className={`w-1.5 h-1.5 rounded-full ${kasus.tanggalPengajuanRefund ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                                          <span>Klaim Refund Depo: {kasus.tanggalPengajuanRefund ? formatLocalDate(kasus.tanggalPengajuanRefund) : "Belum Dilayangkan"}</span>
                                        </p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Container list internally */}
                                  <div className="space-y-2">
                                    <span className="font-bold text-[10px] uppercase text-slate-500">Rincian Kontainer ({kasus.kontainers?.length || 0})</span>
                                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-inner">
                                      <table className="w-full text-left text-[11px] font-medium text-slate-600">
                                        <thead>
                                          <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200">
                                            <th className="py-2.5 px-4 font-mono">No. Kontainer</th>
                                            <th className="py-2.5 px-4">Invoice Repair</th>
                                            <th className="py-2.5 px-4 text-right">Biaya Repair</th>
                                            <th className="py-2.5 px-4 text-right">Adm</th>
                                            <th className="py-2.5 px-4 text-right">PPN</th>
                                            <th className="py-2.5 px-4 text-right">Total Invoice</th>
                                            <th className="py-2.5 px-4 text-center">Status</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 font-mono text-slate-705">
                                          {kasus.kontainers?.map((k, i) => (
                                            <tr key={k.id || i} className="hover:bg-slate-50/50">
                                              <td className="py-2 px-4 uppercase font-bold text-slate-800">{k.nomorKontainer}</td>
                                              <td className="py-2 px-4">
                                                <span>{k.nomorInvoice}</span>
                                                <span className="text-[10px] text-slate-400 font-sans block">{formatLocalDate(k.tanggalInvoice)}</span>
                                              </td>
                                              <td className="py-2 px-4 text-right">{formatRupiah(k.biayaRepair)}</td>
                                              <td className="py-2 px-4 text-right">{formatRupiah(k.admRepair)}</td>
                                              <td className="py-2 px-4 text-right font-mono">{formatRupiah(k.ppnRepair)}</td>
                                              <td className="py-2 px-4 text-right font-bold text-slate-900">{formatRupiah(k.totalInvoice)}</td>
                                              <td className="py-2 px-4 text-center">
                                                <span className={`inline-block py-0.5 px-2 rounded -translate-y-0.5 text-[9px] font-extrabold uppercase font-sans ${
                                                  k.statusKontainer === "selesai" || k.statusKontainer === "refund_selesai"
                                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                    : "bg-blue-50 text-blue-700 border border-blue-155"
                                                }`}>
                                                  {k.statusKontainer.replace(/_/g, " ")}
                                                </span>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* GEMINI AI ASSIST REPORT ACTION DECK */}
          <div id="repair-gemini-ai-analysis-assist" className="bg-gradient-to-br from-slate-900 to-slate-850 text-white rounded-2xl border border-slate-800 shadow-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shadow-inner">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight">Gemini AI Asisten Penanganan Waiving</h3>
                  <p className="text-[10px] text-slate-400">Analisis hambatan, kaji CS pelayaran lambat, dan susun skala taktis</p>
                </div>
              </div>
              <button
                onClick={runAiAnalysis}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl cursor-pointer shadow-md shadow-purple-900/30 transition-all active:scale-95 shrink-0"
              >
                {analyzing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menganalisis Kasus...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Rencana Aksi AI</span>
                  </>
                )}
              </button>
            </div>

            {aiReport ? (
              <div className="bg-slate-950/70 p-4 border border-white/5 rounded-xl text-left">
                <div className="text-xs space-y-4 leading-relaxed font-sans text-slate-200 h-[220px] overflow-y-auto whitespace-pre-wrap pr-1">
                  {aiReport}
                </div>
                <p className="text-[9px] text-slate-500 italic mt-3 text-right">
                  * Dihasilkan oleh Gemini 1.5 Flash berdasarkan status berkas repair logistik Anda.
                </p>
              </div>
            ) : (
              <div className="p-6 bg-slate-950/20 rounded-xl border border-white/5 text-center text-slate-400 space-y-2">
                <HelpCircle className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-300">Belum Ada Rencana Kerja AI</p>
                <p className="text-[10px] text-slate-500 max-w-md mx-auto">
                  Tekan tombol &quot;Rencana Aksi AI&quot; untuk meminta Gemini menganalisis seluruh data kasus repair di atas demi memitigasi selisih dana.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
