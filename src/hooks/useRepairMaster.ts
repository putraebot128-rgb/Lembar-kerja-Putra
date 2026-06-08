/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import { useState, useEffect, useCallback } from "react";
import { MasterCustomer, MasterPelayaran, MasterDepo } from "../types/repair";
import {
  fetchMasterCustomers,
  saveMasterCustomer,
  deleteMasterCustomer,
  fetchMasterPelayaran,
  saveMasterPelayaran,
  deleteMasterPelayaran,
  fetchMasterDepo,
  saveMasterDepo,
  deleteMasterDepo,
} from "../utils/firebaseRepairStorage";

export function useRepairMaster(userId: string | null) {
  const [customers, setCustomers] = useState<MasterCustomer[]>([]);
  const [pelayarans, setPelayarans] = useState<MasterPelayaran[]>([]);
  const [depos, setDepos] = useState<MasterDepo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCustomers = useCallback(async () => {
    if (!userId) return;
    try {
      const fetched = await fetchMasterCustomers(userId);
      setCustomers(fetched);
    } catch (err: any) {
      console.error("Gagal memuat master customer:", err);
    }
  }, [userId]);

  const refreshPelayarans = useCallback(async () => {
    if (!userId) return;
    try {
      const fetched = await fetchMasterPelayaran(userId);
      setPelayarans(fetched);
    } catch (err: any) {
      console.error("Gagal memuat master pelayaran:", err);
    }
  }, [userId]);

  const refreshDepos = useCallback(async () => {
    if (!userId) return;
    try {
      const fetched = await fetchMasterDepo(userId);
      setDepos(fetched);
    } catch (err: any) {
      console.error("Gagal memuat master depo:", err);
    }
  }, [userId]);

  const refreshAll = useCallback(async () => {
    if (!userId) {
      setCustomers([]);
      setPelayarans([]);
      setDepos([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Load all lists
      const [cust, pel, dp] = await Promise.all([
        fetchMasterCustomers(userId),
        fetchMasterPelayaran(userId),
        fetchMasterDepo(userId),
      ]);

      let finalCust = cust;
      let finalPel = pel;
      let finalDp = dp;

      // Seed default master data if completely empty
      if (cust.length === 0 && pel.length === 0 && dp.length === 0) {
        // Seed default Customer
        const defaultCust = await saveMasterCustomer(userId, {
          nama: "PT. Krakatau Logistik Indonesia",
          alamat: "Jl. Industri No. 12, Cilandak, Jakarta Selatan",
          kontakPIC: "Budi Santoso",
          teleponPIC: "081234567890",
          npwp: "01.234.567.8-012.000",
          emailResmi: "info@krakataulogistics.co.id",
          catatanKhusus: "Customer VIP logistik baja nasional.",
        });

        // Seed default Pelayaran
        const defaultPel = await saveMasterPelayaran(userId, {
          nama: "Maersk Line Indonesia",
          kontakPIC: "Rian Hermawan",
          emailPengajuanWaive: "cs.waive.id@maersk.com",
          batasWaktuPengajuan: 7,
          metodePengajuan: "online",
          portalOnline: "https://hub.maersk.com/waive",
          persyaratanDokumen: [
            { id: "req-1", namaDokumen: "Invoice Repair Asli", wajib: true },
            { id: "req-2", namaDokumen: "EIR (Equipment Interchange Receipt)", wajib: true },
            { id: "req-3", namaDokumen: "Foto Kerusakan Kontainer", wajib: true },
            { id: "req-4", namaDokumen: "Surat Kuasa Waive", wajib: true },
          ],
          ketentuanKhusus: "Batas waktu waive adalah 7 hari kalender sejak tanggal invoice diterbitkan depo.",
          catatan: "Sangat ketat perihal tenggat pengajuan waive.",
        });

        const defaultPel2 = await saveMasterPelayaran(userId, {
          nama: "Samudera Indonesia",
          kontakPIC: "Dewi Lestari",
          emailPengajuanWaive: "waive.repair@samudera.id",
          batasWaktuPengajuan: 10,
          metodePengajuan: "online",
          portalOnline: "https://samudera.id/portal/repair",
          persyaratanDokumen: [
            { id: "req-21", namaDokumen: "Invoice Repair Asli", wajib: true },
            { id: "req-22", namaDokumen: "Foto Sebelum & Sesudah Repair", wajib: true },
            { id: "req-23", namaDokumen: "Form Pengajuan Waive Internal", wajib: false },
          ],
          ketentuanKhusus: "Persetujuan waive sebagian berkisar antara 40% - 80% dari total invoice.",
          catatan: "Komunikasi CS lumayan responsif via email.",
        });

        // Seed default Depo
        const defaultDepo = await saveMasterDepo(userId, {
          nama: "Depo Kalibaru Sejahtera",
          lokasi: "Tanjung Priok, Jakarta Utara",
          alamat: "Jl. Kalibaru Barat No. 25, Jakarta Utara",
          kontakPIC: "Hendra Wijaya",
          telepon: "021-4321098",
          email: "ops.repair@kalibarudepo.com",
          persyaratanRefund: [
            { id: "ref-1", namaDokumen: "Kuitansi Pengembalian Asli", wajib: true },
            { id: "ref-2", namaDokumen: "Persetujuan Waive Pelayaran", wajib: true },
            { id: "ref-3", namaDokumen: "Invoice Final Depo", wajib: true },
            { id: "ref-4", namaDokumen: "Surat Kuasa Refund", wajib: true },
          ],
          ketentuanKhusus: "Refund diproses maksimal 14 hari kerja setelah berkas fisik diterima lengkap.",
          catatan: "Lokasi depo padat, pastikan berkas fisik dikirim via kurir.",
        });

        finalCust = [defaultCust];
        finalPel = [defaultPel, defaultPel2];
        finalDp = [defaultDepo];
      }

      setCustomers(finalCust);
      setPelayarans(finalPel);
      setDepos(finalDp);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat data master repair");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const addCustomer = async (data: Omit<MasterCustomer, "id" | "createdAt" | "updatedAt">) => {
    if (!userId) throw new Error("Belum login");
    const saved = await saveMasterCustomer(userId, data);
    setCustomers((prev) => [saved, ...prev]);
    return saved;
  };

  const updateCustomer = async (data: MasterCustomer) => {
    if (!userId) throw new Error("Belum login");
    const saved = await saveMasterCustomer(userId, data);
    setCustomers((prev) => prev.map((c) => (c.id === data.id ? saved : c)));
  };

  const removeCustomer = async (id: string) => {
    await deleteMasterCustomer(id);
    setCustomers((prev) => prev.filter((c) => c.id !== id));
  };

  const addPelayaran = async (data: Omit<MasterPelayaran, "id" | "createdAt" | "updatedAt">) => {
    if (!userId) throw new Error("Belum login");
    const saved = await saveMasterPelayaran(userId, data);
    setPelayarans((prev) => [saved, ...prev]);
    return saved;
  };

  const updatePelayaran = async (data: MasterPelayaran) => {
    if (!userId) throw new Error("Belum login");
    const saved = await saveMasterPelayaran(userId, data);
    setPelayarans((prev) => prev.map((p) => (p.id === data.id ? saved : p)));
  };

  const removePelayaran = async (id: string) => {
    await deleteMasterPelayaran(id);
    setPelayarans((prev) => prev.filter((p) => p.id !== id));
  };

  const addDepo = async (data: Omit<MasterDepo, "id" | "createdAt" | "updatedAt">) => {
    if (!userId) throw new Error("Belum login");
    const saved = await saveMasterDepo(userId, data);
    setDepos((prev) => [saved, ...prev]);
    return saved;
  };

  const updateDepo = async (data: MasterDepo) => {
    if (!userId) throw new Error("Belum login");
    const saved = await saveMasterDepo(userId, data);
    setDepos((prev) => prev.map((d) => (d.id === data.id ? saved : d)));
  };

  const removeDepo = async (id: string) => {
    await deleteMasterDepo(id);
    setDepos((prev) => prev.filter((d) => d.id !== id));
  };

  return {
    customers,
    pelayarans,
    depos,
    loading,
    error,
    addCustomer,
    updateCustomer,
    removeCustomer,
    addPelayaran,
    updatePelayaran,
    removePelayaran,
    addDepo,
    updateDepo,
    removeDepo,
    refreshAll,
  };
}
