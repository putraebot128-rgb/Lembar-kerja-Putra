/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  CalendarDays,
  KanbanSquare,
  Settings,
  X,
  Menu,
  LogOut,
  Sparkles,
  Box,
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  user: any;
  onLogout: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  user,
  onLogout,
}: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "entities", label: "Entitas", icon: Building2 },
    { id: "tasks", label: "Semua Tugas", icon: ClipboardList },
    { id: "calendar", label: "Kalender", icon: CalendarDays },
    { id: "kanban", label: "Kanban Board", icon: KanbanSquare },
    { id: "repair", label: "Repair Container", icon: Box },
    { id: "settings", label: "Pengaturan", icon: Settings },
  ];

  return (
    <>
      {/* Mobile Hamburger Header */}
      <header className="md:hidden flex items-center justify-between bg-slate-900 text-white px-4 py-3 fixed top-0 left-0 w-full z-40 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold text-white tracking-widest text-sm">
            TD
          </div>
          <span className="font-semibold text-lg font-sans tracking-tight">TaxDesk</span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1 text-slate-300 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
          aria-label="Toggle Menu"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Sidebar overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-[240px] bg-slate-900 text-slate-300 z-50 flex flex-col justify-between border-r border-slate-800 transition-transform duration-300 transform md:transform-none ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Logo / Header */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center font-extrabold text-white text-lg shadow-md shadow-blue-900/30">
                T
              </div>
              <div>
                <h1 className="font-bold text-lg text-white font-sans tracking-tight leading-none">
                  TaxDesk
                </h1>
                <span className="text-[10px] text-slate-400">Tax Accounting Task Manager</span>
              </div>
            </div>
            {/* Close button on mobile */}
            <button
              onClick={() => setIsOpen(false)}
              className="md:hidden p-1 text-slate-400 hover:text-white rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id || (item.id === "repair" && activeTab === "repair_templates");
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                      isActive
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-600/10 font-semibold"
                        : "text-slate-400 hover:bg-slate-850 hover:text-slate-100"
                    }`}
                  >
                    <IconComp className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-450"}`} />
                    <span>{item.label}</span>
                  </button>
                  
                  {item.id === "repair" && (activeTab === "repair" || activeTab === "repair_templates") && (
                    <div className="pl-9 pr-1 py-1 space-y-1">
                      <button
                        onClick={() => {
                          setActiveTab("repair");
                          setIsOpen(false);
                        }}
                        className={`w-full text-left py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          activeTab === "repair"
                            ? "text-white bg-slate-800"
                            : "text-slate-400 hover:text-white hover:bg-slate-850"
                        }`}
                      >
                        • Daftar Berkas
                      </button>
                      <button
                        onClick={() => {
                          setActiveTab("repair_templates");
                          setIsOpen(false);
                        }}
                        className={`w-full text-left py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          activeTab === "repair_templates"
                            ? "text-white bg-slate-800"
                            : "text-slate-400 hover:text-white hover:bg-slate-850"
                        }`}
                      >
                        • Pengaturan Template
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* User profile & Logout */}
        {user && (
          <div className="p-4 border-t border-slate-800 bg-slate-900/80">
            <div className="flex items-center gap-3 mb-4">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="w-10 h-10 rounded-full border border-slate-700"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-700 text-white font-bold flex items-center justify-center uppercase">
                  {user.displayName?.[0] || user.email?.[0] || "U"}
                </div>
              )}
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-white truncate leading-none mb-1">
                  {user.displayName || "Pengguna TaxDesk"}
                </p>
                <p className="text-[11px] text-slate-450 truncate">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Sesi</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
