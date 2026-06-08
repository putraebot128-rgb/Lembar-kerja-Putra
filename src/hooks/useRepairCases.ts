/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from "react";
import { RepairCase, RepairDocument } from "../types/repair";
import {
  fetchUserRepairCases,
  addRepairCaseToFirestore,
  updateRepairCaseInFirestore,
  deleteRepairCaseFromFirestore,
  uploadRepairFile,
} from "../utils/firebaseRepairStorage";

export function useRepairCases(userId: string | null, userDisplayName: string | null) {
  const [cases, setCases] = useState<RepairCase[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCases = useCallback(async () => {
    if (!userId) {
      setCases([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const fetched = await fetchUserRepairCases(userId);
      setCases(fetched);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat kasus repair");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshCases();
  }, [refreshCases]);

  const addCase = async (
    caseData: Omit<RepairCase, "id" | "createdAt" | "updatedAt" | "completedAt" | "userId" | "documents" | "activityLogs" | "statusKasus">
  ): Promise<RepairCase> => {
    if (!userId) throw new Error("Akses ditolak: User belum terautentikasi.");
    try {
      const newCase = await addRepairCaseToFirestore(
        caseData,
        userId,
        userDisplayName || "Staf Pajak"
      );
      setCases((prev) => [newCase, ...prev]);
      return newCase;
    } catch (err: any) {
      setError(err?.message || "Gagal mendaftarkan kasus repair");
      throw err;
    }
  };

  const updateCase = async (updatedCase: RepairCase): Promise<void> => {
    try {
      await updateRepairCaseInFirestore(updatedCase);
      setCases((prev) =>
        prev.map((c) => (c.id === updatedCase.id ? updatedCase : c))
      );
    } catch (err: any) {
      setError(err?.message || "Gagal memperbarui kasus repair");
      throw err;
    }
  };

  const deleteCase = async (caseId: string): Promise<void> => {
    try {
      await deleteRepairCaseFromFirestore(caseId);
      setCases((prev) => prev.filter((c) => c.id !== caseId));
    } catch (err: any) {
      setError(err?.message || "Gagal menghapus kasus repair");
      throw err;
    }
  };

  const uploadCaseFile = async (
    caseId: string,
    file: File,
    stage: string
  ): Promise<RepairDocument> => {
    if (!userId) throw new Error("User belum masuk");
    try {
      const docItem = await uploadRepairFile(userId, caseId, file, stage);
      
      // Update case with new document local state
      setCases((prev) =>
        prev.map((c) => {
          if (c.id === caseId) {
            const updatedDocs = [...c.documents, docItem];
            const updated = {
              ...c,
              documents: updatedDocs,
              updatedAt: Date.now(),
            };
            // Sync behind the scenes
            updateRepairCaseInFirestore(updated);
            return updated;
          }
          return c;
        })
      );
      return docItem;
    } catch (err: any) {
      console.error("Gagal mengunggah file:", err);
      throw err;
    }
  };

  return {
    cases,
    loading,
    error,
    addCase,
    updateCase,
    deleteCase,
    uploadCaseFile,
    refreshCases,
  };
}
