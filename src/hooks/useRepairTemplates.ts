/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from "react";
import { RepairTemplate, RepairTemplateType } from "../types/repair";
import {
  fetchUserRepairTemplates,
  saveRepairTemplateInFirestore,
  resetRepairTemplateInFirestore,
} from "../utils/firebaseRepairStorage";

export function useRepairTemplates(userId: string | null) {
  const [templates, setTemplates] = useState<RepairTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    if (!userId) {
      setTemplates([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const tmpls = await fetchUserRepairTemplates(userId);
      setTemplates(tmpls);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat template kerja.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const saveTemplateContent = async (templateId: string, konten: string) => {
    if (!userId) return;
    try {
      await saveRepairTemplateInFirestore(userId, templateId, konten);
      setTemplates((prev) =>
        prev.map((t) => (t.id === templateId ? { ...t, konten, updatedAt: Date.now() } : t))
      );
    } catch (err: any) {
      console.error(err);
      throw err;
    }
  };

  const resetTemplateContent = async (templateId: string, type: RepairTemplateType) => {
    if (!userId) return "";
    try {
      const originalText = await resetRepairTemplateInFirestore(userId, templateId, type);
      setTemplates((prev) =>
        prev.map((t) => (t.id === templateId ? { ...t, konten: originalText, updatedAt: Date.now() } : t))
      );
      return originalText;
    } catch (err: any) {
      console.error(err);
      throw err;
    }
  };

  return {
    templates,
    loading,
    error,
    saveTemplate: saveTemplateContent,
    resetTemplate: resetTemplateContent,
  };
}
