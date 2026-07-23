import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Car,
  FileWarning,
  CreditCard,
  Users,
  BarChart3,
  Receipt,
  X
} from "lucide-react"

interface SidebarItem {
  name: string
  href: string
  icon: React.ElementType
}

const officerNav: SidebarItem[] = [
  { name: "Dashboard", href: "/officer", icon: LayoutDashboard },
  { name: "Violations", href: "/officer/violations", icon: Car },
  { name: "Fine Rules", href: "/officer/rules", icon: FileWarning },
  { name: "Transactions", href: "/officer/transactions", icon: CreditCard },
  { name: "Members", href: "/officer/members", icon: Users },
  { name: "Reports", href: "/officer/reports", icon: BarChart3 },
]

const memberNav: SidebarItem[] = [
  { name: "Dashboard", href: "/member", icon: LayoutDashboard },
  { name: "My Violations", href: "/member/violations", icon: Car },
  { name: "Payments", href: "/member/payments", icon: Receipt },
]

interface SidebarProps {
  role: "officer" | "member";
  isMobileOpen?: boolean;
  isTabletCollapsed?: boolean;
  closeMobile?: () => void;
}

export function Sidebar({ role, isMobileOpen = false, isTabletCollapsed = false, closeMobile }: SidebarProps) {
  const pathname = usePathname()
  const navItems = role === "officer" ? officerNav : memberNav

  return (
    <div
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r bg-white transition-all duration-300 ease-in-out md:static",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        isTabletCollapsed ? "md:w-20 lg:w-64" : "w-[80vw] max-w-[280px] md:w-64"
      )}
    >
      <div className="flex h-16 items-center justify-between px-6 border-b shrink-0">
        <span className={cn(
          "text-xl font-bold tracking-tight text-blue-600 transition-opacity",
          isTabletCollapsed && "md:opacity-0 lg:opacity-100"
        )}>
          BenzParking <span className="text-gray-900">PRO</span>
        </span>
        <button
          onClick={closeMobile}
          className="md:hidden p-2 -mr-2 text-gray-500 hover:bg-gray-100 rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-6 hide-scrollbar">
        <nav className="grid gap-1 px-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => {
                  if (closeMobile) closeMobile();
                }}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all group",
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-900",
                  isTabletCollapsed && "md:justify-center lg:justify-start"
                )}
                title={isTabletCollapsed ? item.name : undefined}
              >
                <item.icon className={cn(
                  "h-5 w-5 shrink-0 transition-transform group-hover:scale-110",
                  isActive ? "text-blue-700" : "text-gray-500"
                )} />
                <span className={cn(
                  "whitespace-nowrap transition-opacity",
                  isTabletCollapsed && "md:hidden lg:inline-block"
                )}>
                  {item.name}
                </span>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="border-t p-4 shrink-0">
        <div className={cn(
          "flex items-center gap-3 px-3 py-2 text-sm text-gray-500",
          isTabletCollapsed && "md:justify-center lg:justify-start"
        )}>
          <div className="h-8 w-8 shrink-0 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-700">
            {role === "officer" ? "O" : "M"}
          </div>
          <div className={cn(
            "flex flex-col whitespace-nowrap overflow-hidden transition-all",
            isTabletCollapsed && "md:hidden lg:flex"
          )}>
            <span className="font-medium text-gray-900 capitalize truncate">{role} Account</span>
            <span className="text-xs truncate">Active Session</span>
          </div>
        </div>
      </div>
    </div>
  )
}
