/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React from "react";
import { KasusStatus } from "../../types/repair";
import { Check, Loader2 } from "lucide-react";

interface RepairTimelineProps {
  currentStatus: KasusStatus;
}

interface StepItem {
  key: string;
  label: string;
  description: string;
}

const RepairTimeline: React.FC<RepairTimelineProps> = ({ currentStatus }) => {
  // Define progressive steps for the timeline
  const steps: StepItem[] = [
    {
      key: "invoice_diterima",
      label: "Invoice Diterima",
      description: "Pendaftaran invoice awal",
    },
    {
      key: "waive_diajukan",
      label: "Waive Diajukan",
      description: "Email/Surat Kuasa dikirim",
    },
    {
      key: "menunggu_jawaban_pelayaran",
      label: "Jawaban Pelayaran",
      description: "Menunggu jawaban persetujuan",
    },
    {
      key: "refund_or_billing",
      label: "Refund / Penagihan",
      description: "Refund ke depo / tagih customer",
    },
    {
      key: "selesai",
      label: "Selesai",
      description: "Seluruh proses ditutup",
    },
  ];

  // Helper logic to find which steps are checked or current
  const getStepState = (stepKey: string): "completed" | "active" | "pending" => {
    // Determine numerical ranks to calculate state
    const order: Record<KasusStatus | "refund_or_billing", number> = {
      invoice_diterima: 0,
      dokumen_dikumpulkan: 0,
      waive_diajukan: 1,
      menunggu_jawaban_pelayaran: 2,
      jawaban_diterima: 2,
      refund_diajukan: 3,
      menunggu_invoice_depo: 3,
      invoice_depo_diterima: 3,
      siap_diteruskan_penagihan: 3,
      refund_or_billing: 3,
      selesai: 4,
    };

    const currentRank = order[currentStatus] || 0;
    const targetRank = order[stepKey as KasusStatus | "refund_or_billing"] ?? 99;

    if (currentRank > targetRank) {
      return "completed";
    } else if (currentRank === targetRank) {
      // In case we are currently in steps mapped to rank 3
      if (stepKey === "refund_or_billing" && currentStatus !== "selesai") {
        return "active";
      }
      return currentStatus === stepKey ? "active" : "pending";
    } else {
      return "pending";
    }
  };

  return (
    <div id="repair-timeline-container" className="py-6 px-4 bg-white/70 backdrop-blur-sm rounded-2xl border border-slate-100 shadow-sm mb-6">
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6">Kemajuan Alur Kerja (Timeline)</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
        {steps.map((step, idx) => {
          const state = getStepState(step.key);
          
          return (
            <div key={step.key} className="flex flex-row md:flex-col items-start md:items-center text-left md:text-center relative gap-3 md:gap-2">
              {/* Connector Line for Desktop */}
              {idx < steps.length - 1 && (
                <div 
                  className={`hidden md:block absolute top-5 left-[calc(50%+1.5rem)] right-0 h-0.5 z-0 transition-colors duration-300 ${
                    getStepState(steps[idx + 1].key) === "completed" || getStepState(step.key) === "completed" 
                      ? "bg-slate-300" 
                      : "bg-slate-100"
                  }`} 
                />
              )}

              {/* Bullet Circle */}
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 font-bold text-sm z-10 transition-all duration-300 ${
                  state === "completed"
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : state === "active"
                    ? "bg-blue-500 border-blue-500 text-white animate-pulse"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                {state === "completed" ? (
                  <Check className="w-5 h-5 stroke-[2.5]" />
                ) : state === "active" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              {/* Label & Description */}
              <div className="flex flex-col md:items-center">
                <span className={`text-xs font-bold ${state === "active" ? "text-blue-600" : state === "completed" ? "text-slate-800" : "text-slate-400"}`}>
                  {step.label}
                </span>
                <span className="text-[10px] text-slate-400 leading-tight block md:max-w-[124px]">
                  {step.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RepairTimeline;
