"use client";

import * as React from "react"
import { useState } from "react"
import { Sidebar } from "./Sidebar"
import { Topbar } from "./Topbar"

export function DashboardLayout({ 
  children,
  role 
}: { 
  children: React.ReactNode
  role: "officer" | "member"
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isTabletCollapsed, setIsTabletCollapsed] = useState(false);

  React.useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileOpen]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar 
        role={role} 
        isMobileOpen={isMobileOpen}
        isTabletCollapsed={isTabletCollapsed}
        closeMobile={() => setIsMobileOpen(false)}
      />
      
      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-900/80 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <div className="flex flex-1 flex-col overflow-hidden w-full transition-all duration-300">
        <Topbar 
          role={role} 
          toggleMobile={() => setIsMobileOpen(!isMobileOpen)}
          toggleTablet={() => setIsTabletCollapsed(!isTabletCollapsed)}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
