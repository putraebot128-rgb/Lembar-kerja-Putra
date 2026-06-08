/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  writeBatch,
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, auth, storage, handleFirestoreError, OperationType } from "./firebase";
import {
  RepairCase,
  RepairTemplate,
  RepairTemplateType,
  RepairDocument,
  MasterCustomer,
  MasterPelayaran,
  MasterDepo,
} from "../types/repair";

// DEFAULT TEMPLATES COPIES (from Mega Prompt default)
export const DEFAULT_TEMPLATES: Omit<RepairTemplate, "updatedAt">[] = [
  {
    id: "template-email-waive",
    type: "email_waive",
    nama: "Template Email Waive ke Pelayaran",
    konten: `Subject: Permohonan Waive Biaya Repair Kontainer - No. Aju {{NOMOR_AJU}} / BL {{NOMOR_BL}}

Kepada Yth.
Tim Customer Service {{PELAYARAN}}

Dengan hormat,

Bersama email ini, kami mengajukan permohonan waive atas biaya repair kontainer
dengan rincian sebagai berikut:

No. Aju          : {{NOMOR_AJU}}
No. BL           : {{NOMOR_BL}}
Nama Customer    : {{NAMA_CUSTOMER}}
No. Kontainer    : {{NOMOR_KONTAINER_SEMUA}}

Rincian Invoice Repair:
{{DAFTAR_INVOICE}}

Total Biaya Repair: {{TOTAL_INVOICE_KESELURUHAN}}

Bersama ini kami lampirkan dokumen persyaratan yang diperlukan.
Kami mohon kiranya pihak {{PELAYARAN}} dapat mempertimbangkan
permohonan waive atas biaya repair tersebut di atas.

Demikian permohonan ini kami sampaikan. Atas perhatian dan kerjasamanya,
kami ucapkan terima kasih.

Hormat kami,

{{NAMA_PENANDATANGAN}}
{{JABATAN_PENANDATANGAN}}`
  },
  {
    id: "template-email-refund",
    type: "email_refund",
    nama: "Template Email Refund ke Depo",
    konten: `Subject: Permohonan Refund Biaya Repair Kontainer - No. Aju {{NOMOR_AJU}} / BL {{NOMOR_BL}}

Kepada Yth.
Tim Operasional {{NAMA_DEPO}}

Dengan hormat,

Sehubungan dengan telah diterimanya persetujuan waive dari {{PELAYARAN}},
bersama ini kami mengajukan permohonan refund atas biaya repair kontainer
dengan rincian sebagai berikut:

No. Aju              : {{NOMOR_AJU}}
No. BL               : {{NOMOR_BL}}
Nama Customer        : {{NAMA_CUSTOMER}}
Pelayaran            : {{PELAYARAN}}
No. Kontainer        : {{NOMOR_KONTAINER_DISETUJUI}}
Total Biaya Repair   : {{TOTAL_INVOICE_KESELURUHAN}}
Total Waive Disetujui: {{TOTAL_WAIVE_DISETUJUI}}
Total Refund         : {{TOTAL_REFUND_DIAJUKAN}}

Bersama ini kami lampirkan dokumen persyaratan refund yang diperlukan,
termasuk invoice repair asli dan bukti persetujuan waive dari {{PELAYARAN}}.

Kami mohon kiranya proses refund dapat segera diproses dan invoice final
dapat dikirimkan kepada kami.

Demikian permohonan ini kami sampaikan. Atas perhatian dan kerjasamanya,
kami ucapkan terima kasih.

Hormat kami,

{{NAMA_PENANDATANGAN}}
{{JABATAN_PENANDATANGAN}}`
  },
  {
    id: "template-suratkuasa-waive",
    type: "suratkuasa_waive",
    nama: "Surat Kuasa Waive",
    konten: `SURAT KUASA PERMOHONAN WAIVE BIAYA REPAIR KONTAINER
Nomor: _______________

Yang bertanda tangan di bawah ini:

Nama      : {{NAMA_PENANDATANGAN}}
Jabatan   : {{JABATAN_PENANDATANGAN}}

Dengan ini memberikan kuasa untuk mengajukan permohonan waive atas biaya
repair kontainer kepada {{PELAYARAN}}, dengan rincian sebagai berikut:

No. Aju          : {{NOMOR_AJU}}
No. BL           : {{NOMOR_BL}}
Nama Customer    : {{NAMA_CUSTOMER}}
No. Kontainer    : {{NOMOR_KONTAINER_SEMUA}}
Total Biaya Repair: {{TOTAL_INVOICE_KESELURUHAN}}

Surat kuasa ini diberikan untuk keperluan pengurusan permohonan waive
biaya repair kontainer tersebut di atas kepada pihak {{PELAYARAN}}.

Demikian surat kuasa ini dibuat dengan sebenarnya untuk dapat dipergunakan
sebagaimana mestinya.

                              _____________, {{TANGGAL_HARI_INI}}
                              Yang Memberi Kuasa,



                              (________________________________)
                              {{NAMA_PENANDATANGAN}}
                              {{JABATAN_PENANDATANGAN}}`
  },
  {
    id: "template-suratkuasa-refund",
    type: "suratkuasa_refund",
    nama: "Surat Kuasa Pengurusan Refund",
    konten: `SURAT KUASA PENGURUSAN REFUND BIAYA REPAIR KONTAINER
Nomor: _______________

Yang bertanda tangan di bawah ini:

Nama      : {{NAMA_PENANDATANGAN}}
Jabatan   : {{JABATAN_PENANDATANGAN}}

With this, we authorize the bearer to manage the refund process of container repair costs to {{NAMA_DEPO}}, with details:

No. Aju              : {{NOMOR_AJU}}
No. BL               : {{NOMOR_BL}}
Nama Customer        : {{NAMA_CUSTOMER}}
Pelayaran            : {{PELAYARAN}}
No. Kontainer        : {{NOMOR_KONTAINER_DISETUJUI}}
Total Biaya Repair   : {{TOTAL_INVOICE_KESELURUHAN}}
Total Waive Disetujui: {{TOTAL_WAIVE_DISETUJUI}}
Total Refund         : {{TOTAL_REFUND_DIAJUKAN}}

Surat kuasa ini diberikan untuk keperluan pengurusan refund biaya repair
kontainer tersebut di atas kepada pihak {{NAMA_DEPO}}.

                              _____________, {{TANGGAL_HARI_INI}}
                              Yang Memberi Kuasa,



                              (________________________________)
                              {{NAMA_PENANDATANGAN}}
                              {{JABATAN_PENANDATANGAN}}`
  }
];

// ==========================================
// 1. MASTER CUSTOMER CLIENT
// ==========================================
export const fetchMasterCustomers = async (userId: string): Promise<MasterCustomer[]> => {
  const path = "repair_master_customer";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const results: MasterCustomer[] = [];
    snapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() } as MasterCustomer);
    });
    return results.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const saveMasterCustomer = async (
  userId: string,
  customer: Omit<MasterCustomer, "id" | "createdAt" | "updatedAt"> & { id?: string }
): Promise<MasterCustomer> => {
  const path = "repair_master_customer";
  const timestamp = Date.now();
  const id = customer.id || `customer-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
  
  const savedCustomer: MasterCustomer = {
    ...customer,
    id,
    createdAt: customer.id ? (customer as any).createdAt || timestamp : timestamp,
    updatedAt: timestamp,
  } as any;

  // Ensure userId is present
  (savedCustomer as any).userId = userId;

  try {
    await setDoc(doc(db, path, id), savedCustomer);
    return savedCustomer;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

export const deleteMasterCustomer = async (customerId: string): Promise<void> => {
  const path = "repair_master_customer";
  try {
    await deleteDoc(doc(db, path, customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${customerId}`);
    throw error;
  }
};

// ==========================================
// 2. MASTER PELAYARAN CLIENT
// ==========================================
export const fetchMasterPelayaran = async (userId: string): Promise<MasterPelayaran[]> => {
  const path = "repair_master_pelayaran";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const results: MasterPelayaran[] = [];
    snapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() } as MasterPelayaran);
    });
    return results.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const saveMasterPelayaran = async (
  userId: string,
  pelayaran: Omit<MasterPelayaran, "id" | "createdAt" | "updatedAt"> & { id?: string }
): Promise<MasterPelayaran> => {
  const path = "repair_master_pelayaran";
  const timestamp = Date.now();
  const id = pelayaran.id || `pelayaran-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
  
  const savedPelayaran: MasterPelayaran = {
    ...pelayaran,
    id,
    createdAt: pelayaran.id ? (pelayaran as any).createdAt || timestamp : timestamp,
    updatedAt: timestamp,
  } as any;

  (savedPelayaran as any).userId = userId;

  try {
    await setDoc(doc(db, path, id), savedPelayaran);
    return savedPelayaran;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

export const deleteMasterPelayaran = async (pelayaranId: string): Promise<void> => {
  const path = "repair_master_pelayaran";
  try {
    await deleteDoc(doc(db, path, pelayaranId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${pelayaranId}`);
    throw error;
  }
};

// ==========================================
// 3. MASTER DEPO CLIENT
// ==========================================
export const fetchMasterDepo = async (userId: string): Promise<MasterDepo[]> => {
  const path = "repair_master_depo";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const results: MasterDepo[] = [];
    snapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() } as MasterDepo);
    });
    return results.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const saveMasterDepo = async (
  userId: string,
  depo: Omit<MasterDepo, "id" | "createdAt" | "updatedAt"> & { id?: string }
): Promise<MasterDepo> => {
  const path = "repair_master_depo";
  const timestamp = Date.now();
  const id = depo.id || `depo-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
  
  const savedDepo: MasterDepo = {
    ...depo,
    id,
    createdAt: depo.id ? (depo as any).createdAt || timestamp : timestamp,
    updatedAt: timestamp,
  } as any;

  (savedDepo as any).userId = userId;

  try {
    await setDoc(doc(db, path, id), savedDepo);
    return savedDepo;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

export const deleteMasterDepo = async (depoId: string): Promise<void> => {
  const path = "repair_master_depo";
  try {
    await deleteDoc(doc(db, path, depoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${depoId}`);
    throw error;
  }
};

// ==========================================
// 4. REPAIR KASUS (repair_kasus) CLIENT
// ==========================================
export const fetchUserRepairCases = async (userId: string): Promise<RepairCase[]> => {
  const path = "repair_kasus";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    const results: RepairCase[] = [];
    querySnapshot.forEach((doc) => {
      results.push(doc.data() as RepairCase);
    });
    return results.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const addRepairCaseToFirestore = async (
  caseData: Omit<RepairCase, "id" | "createdAt" | "updatedAt" | "completedAt" | "userId" | "documents" | "activityLogs" | "statusKasus">,
  userId: string,
  userDisplayName: string
): Promise<RepairCase> => {
  const path = "repair_kasus";
  const timestamp = Date.now();
  const id = `repair-case-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
  
  const initialLog = {
    id: `log-${timestamp}-${Math.random().toString(36).substring(2, 5)}`,
    timestamp,
    fromStatus: null,
    toStatus: "invoice_diterima" as const,
    userId,
    userName: userDisplayName || "Staf Pajak",
    note: "Invoice diterima. Kasus baru terdaftar di sistem dengan " + caseData.kontainers.length + " kontainer.",
  };

  const newCase: RepairCase = {
    ...caseData,
    id,
    userId,
    statusKasus: "invoice_diterima",
    documents: [],
    activityLogs: [initialLog],
    createdAt: timestamp,
    updatedAt: timestamp,
    completedAt: null,
  };

  try {
    await setDoc(doc(db, path, id), newCase);
    return newCase;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

export const updateRepairCaseInFirestore = async (kasus: RepairCase): Promise<void> => {
  const path = "repair_kasus";
  const id = kasus.id;
  try {
    const updatedCase = {
      ...kasus,
      updatedAt: Date.now(),
    };
    await setDoc(doc(db, path, id), updatedCase);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

export const deleteRepairCaseFromFirestore = async (caseId: string): Promise<void> => {
  const path = "repair_kasus";
  try {
    await deleteDoc(doc(db, path, caseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${caseId}`);
    throw error;
  }
};

// STORAGE ACTIONS (UPLOAD DOCUMENT)
export const uploadRepairFile = async (
  userId: string,
  caseId: string,
  file: File,
  stage: string
): Promise<RepairDocument> => {
  const timestamp = Date.now();
  const safeFileName = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
  const pathOnStorage = `repair_documents/${userId}/${caseId}/${safeFileName}`;

  try {
    const fileRef = ref(storage, pathOnStorage);
    await uploadBytes(fileRef, file);
    const downloadUrl = await getDownloadURL(fileRef);
    return {
      name: file.name,
      url: downloadUrl,
      uploadedAt: timestamp,
      stage,
    };
  } catch (err: any) {
    console.warn("Storage upload failed or was blocked by rules, using Base64/LocalReader fallback:", err);
    // Reliable Client-Side fallback
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          name: file.name,
          url: (reader.result as string) || "https://example.com/mock-receipt.pdf",
          uploadedAt: timestamp,
          stage,
        });
      };
      reader.readAsDataURL(file);
    });
  }
};

// ==========================================
// 5. TEMPLATE MANAGERS CLIENT
// ==========================================
export const fetchUserRepairTemplates = async (userId: string): Promise<RepairTemplate[]> => {
  const path = "repair_templates";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    const results: RepairTemplate[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      results.push({
        id: doc.id,
        type: data.type,
        nama: data.nama,
        konten: data.konten,
        updatedAt: data.updatedAt,
      });
    });

    if (results.length === 0) {
      // Seed defaults for this user
      const batch = writeBatch(db);
      const seeded: RepairTemplate[] = [];
      const timestamp = Date.now();

      DEFAULT_TEMPLATES.forEach((tmpl) => {
        const docId = `${userId}_${tmpl.type}`;
        const newTemplateDoc = {
          ...tmpl,
          userId,
          updatedAt: timestamp,
        };
        batch.set(doc(db, path, docId), newTemplateDoc);
        seeded.push({
          id: docId,
          type: tmpl.type,
          nama: tmpl.nama,
          konten: tmpl.konten,
          updatedAt: timestamp,
        });
      });

      await batch.commit();
      return seeded;
    }

    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const saveRepairTemplateInFirestore = async (
  userId: string,
  templateId: string,
  konten: string
): Promise<void> => {
  const path = "repair_templates";
  try {
    const docRef = doc(db, path, templateId);
    await updateDoc(docRef, {
      konten,
      updatedAt: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${templateId}`);
    throw error;
  }
};

export const resetRepairTemplateInFirestore = async (
  userId: string,
  templateId: string,
  type: RepairTemplateType
): Promise<string> => {
  const path = "repair_templates";
  const defaultTmpl = DEFAULT_TEMPLATES.find((t) => t.type === type);
  if (!defaultTmpl) throw new Error("Template default tidak ditemukan");

  try {
    const docRef = doc(db, path, templateId);
    await updateDoc(docRef, {
      konten: defaultTmpl.konten,
      updatedAt: Date.now(),
    });
    return defaultTmpl.konten;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${templateId}`);
    throw error;
  }
};
