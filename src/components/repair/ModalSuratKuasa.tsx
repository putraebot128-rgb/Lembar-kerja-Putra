/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { FileText, Download, X } from "lucide-react";
import { generateSuratKuasaPDF } from "../../utils/pdfGenerator";

interface ModalSuratKuasaProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  initialContent: string;
  onConfirm: (editedContent: string) => void;
  confirmLabel?: string;
  defaultFilename?: string;
}

const ModalSuratKuasa: React.FC<ModalSuratKuasaProps> = ({
  isOpen,
  onClose,
  title,
  initialContent,
  onConfirm,
  confirmLabel = "Gunakan & Lanjutkan Status",
  defaultFilename = "surat_kuasa",
}) => {
  const [content, setContent] = useState<string>("");

  useEffect(() => {
    if (isOpen) {
      setContent(initialContent);
    }
  }, [isOpen, initialContent]);

  if (!isOpen) return null;

  const handleDownloadPDF = () => {
    generateSuratKuasaPDF(title, content, defaultFilename);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(content);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-2xl w-full max-h-[90vh] flex flex-col animate-scale-up">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">{title}</h2>
              <p className="text-[10px] text-slate-400">Sunting redaksi Surat Kuasa (Power of Attorney) sebelum diunduh</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          
          <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-500">Draft Redaksi Surat Kuasa (Tanpa Kop Surat)</span>
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-purple-600 text-white hover:bg-purple-700 hover:shadow-md cursor-pointer transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh PDF</span>
              </button>
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full h-80 text-xs font-normal font-mono px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all text-slate-800 leading-relaxed"
              required
            />
            
            <p className="text-[10px] text-slate-400 italic leading-relaxed">
              * Surat kuasa ini dicetak sebagai draf awal. Pengguna perlu menyematkan logo/kop surat perusahaan secara terpisah jika diwajibkan oleh depo.
            </p>
          </div>

          {/* Actions Footer */}
          <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/50 rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md cursor-pointer transition-all hover:shadow-lg active:scale-95 flex items-center gap-1.5"
            >
              {confirmLabel}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default ModalSuratKuasa;
