/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { RepairCase, RepairDocument } from "../../types/repair";
import { formatUnixTimestamp } from "../../utils/repairHelpers";
import { Upload, FileIcon, Eye, Download, Check, AlertCircle } from "lucide-react";

interface RepairDocumentsProps {
  kasus: RepairCase;
  uploadingStage: string;
  onUploadFile: (file: File, stage: string) => Promise<RepairDocument>;
}

const RepairDocuments: React.FC<RepairDocumentsProps> = ({
  kasus,
  uploadingStage,
  onUploadFile,
}) => {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    setUploading(true);
    setErrorText(null);
    setSuccess(false);

    try {
      await onUploadFile(file, uploadingStage);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setErrorText("Gagal mengunggah berkas. Coba kembali.");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const getStageLabel = (stage: string) => {
    switch (stage) {
      case "invoice_awal":
        return "Invoice Repair Awal";
      case "balasan_pelayaran":
        return "Persetujuan Pelayaran";
      case "invoice_final_depo":
        return "Invoice Final Depo";
      default:
        return "Dokumen Pendukung";
    }
  };

  const docs = kasus.documents || [];

  return (
    <div id={`docs-panel-${kasus.id}`} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
        <FileIcon className="w-4 h-4 text-slate-500" />
        Dokumen Kasus ({docs.length})
      </h3>

      {/* List of current documents */}
      {docs.length === 0 ? (
        <p className="text-[11px] text-slate-400 italic">Belum ada dokumen yang diunggah.</p>
      ) : (
        <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
          {docs.map((doc, idx) => (
            <div
              key={`${doc.name}-${idx}`}
              className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <div className="p-1.5 bg-slate-200/60 rounded-lg text-slate-500 shrink-0">
                  <FileIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-700 truncate">{doc.name}</p>
                  <p className="text-[9px] text-slate-400">
                    {getStageLabel(doc.stage)} • {formatUnixTimestamp(doc.uploadedAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer referrer"
                  className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-500 hover:text-slate-800 hover:border-slate-300 shadow-xs transition-all active:scale-95"
                  title="Lihat Dokumen"
                >
                  <Eye className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Box Dropzone */}
      <div className="border-t border-slate-100 pt-3">
        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
          Unggah Dokumen ({getStageLabel(uploadingStage)})
        </label>
        
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
          className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[110px] ${
            dragActive
              ? "border-blue-500 bg-blue-50/50"
              : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleChange}
            className="hidden"
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin" />
              <span className="text-[10px] text-slate-400 font-medium">Sedang mengunggah berkas...</span>
            </div>
          ) : success ? (
            <div className="flex flex-col items-center gap-1.5 text-emerald-600">
              <div className="w-7 h-7 rounded-full bg-emerald-50 flex items-center justify-center border border-emerald-100">
                <Check className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold">Unggah Berhasil!</span>
            </div>
          ) : (
            <div className="space-y-1">
              <Upload className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-[10px] text-slate-600 font-bold">
                Tarik-lepas file atau <span className="text-blue-600 hover:underline">pilih file</span>
              </p>
              <p className="text-[9px] text-slate-400">PDF, PNG, JPG, XLS (Max 5MB)</p>
            </div>
          )}
        </div>

        {errorText && (
          <div className="mt-2 flex items-center gap-1 text-[10px] text-red-600 font-medium">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errorText}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RepairDocuments;
