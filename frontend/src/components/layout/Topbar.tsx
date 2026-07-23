"use client";

import * as React from "react"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { LogOut, Bell, Menu, FileText, AlertCircle, CheckCheck, CheckCircle2 } from "lucide-react"
import { fetchViolations } from "@/lib/api"
import { Badge } from "@/components/ui/badge"

interface TopbarProps {
  role: "officer" | "member";
  toggleMobile?: () => void;
  toggleTablet?: () => void;
}

export function Topbar({ role, toggleMobile, toggleTablet }: TopbarProps) {
  const router = useRouter()
  const [notifications, setNotifications] = useState<any[]>([])
  const [readIds, setReadIds] = useState<Set<string>>(new Set())
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const logout = () => {
    localStorage.clear()
    router.push("/")
  }

  const loadNotifications = async () => {
    try {
      if (role === "member") {
        const plate = localStorage.getItem("licensePlate") || ""
        const data = await fetchViolations(plate)
        // Member notifications: Unpaid invoices
        const unpaid = data.filter((v: any) => v.status === "UNPAID")
        setNotifications(unpaid)
      } else if (role === "officer") {
        const data = await fetchViolations()
        
        const storedMap = localStorage.getItem('officerDataMap')
        const isFirstLoad = !storedMap
        let prevDataMap = isFirstLoad ? {} : JSON.parse(storedMap)
        let officerNotifs = JSON.parse(localStorage.getItem('officerNotifs') || '[]')
        let hasNewNotif = false
        
        data.forEach((v: any) => {
          const prevStatus = prevDataMap[v.invoiceId]
          
          if (!prevStatus) {
            // New violation discovered
            if (new Date(v.timestamp).toDateString() === new Date().toDateString()) {
              if (!officerNotifs.find((n: any) => n.id === v.invoiceId + '_new')) {
                officerNotifs.unshift({
                  type: 'new_violation',
                  id: v.invoiceId + '_new',
                  invoiceId: v.invoiceId,
                  licensePlate: v.licensePlate,
                  violationType: v.violationType,
                  timestamp: v.timestamp
                })
                hasNewNotif = true
              }
            }
          } else if (prevStatus === 'UNPAID' && v.status === 'PAID') {
            // Payment received!
            if (!officerNotifs.find((n: any) => n.id === v.invoiceId + '_paid')) {
              officerNotifs.unshift({
                type: 'payment_received',
                id: v.invoiceId + '_paid',
                invoiceId: v.invoiceId,
                licensePlate: v.licensePlate,
                violationType: v.violationType,
                fineAmount: v.fineAmount,
                timestamp: new Date().toISOString()
              })
              hasNewNotif = true
            }
          }
          
          prevDataMap[v.invoiceId] = v.status
        })

        if (hasNewNotif || isFirstLoad) {
          officerNotifs = officerNotifs.slice(0, 50) // keep last 50
          localStorage.setItem('officerNotifs', JSON.stringify(officerNotifs))
          localStorage.setItem('officerDataMap', JSON.stringify(prevDataMap))
        }
        
        setNotifications(officerNotifs)
      }
    } catch (err) {
      console.error("Failed to load notifications", err)
    }
  }

  useEffect(() => {
    loadNotifications()
    const interval = setInterval(loadNotifications, 30000) // poll every 30s
    return () => clearInterval(interval)
  }, [role])

  useEffect(() => {
    try {
      const stored = localStorage.getItem("readNotifs")
      if (stored) {
        setReadIds(new Set(JSON.parse(stored)))
      }
    } catch(e) {}
    
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const markAsRead = (id: string) => {
    const newRead = new Set(readIds)
    newRead.add(id)
    setReadIds(newRead)
    localStorage.setItem("readNotifs", JSON.stringify(Array.from(newRead)))
  }

  const markAllAsRead = (e: React.MouseEvent) => {
    e.stopPropagation()
    const newRead = new Set(readIds)
    notifications.forEach(n => newRead.add(n.id || n.invoiceId))
    setReadIds(newRead)
    localStorage.setItem("readNotifs", JSON.stringify(Array.from(newRead)))
  }

  const unreadCount = notifications.filter(n => !readIds.has(n.id || n.invoiceId)).length

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b bg-white px-4 md:px-6">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleMobile}
          className="md:hidden p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-full"
        >
          <Menu className="h-5 w-5" />
        </button>
        <button 
          onClick={toggleTablet}
          className="hidden md:block lg:hidden p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-full"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold text-gray-800 capitalize truncate">{role} Portal</h1>
      </div>
      
      <div className="flex items-center gap-2 md:gap-4">
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className={`relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors ${showDropdown ? 'bg-gray-100' : ''}`}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border bg-white shadow-lg overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
              <div className="flex items-center justify-between border-b px-4 py-3 bg-gray-50/50">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-gray-900">Notifications</h3>
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {unreadCount} New
                    </Badge>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead}
                    className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="max-h-[350px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-gray-500 flex flex-col items-center gap-2">
                    <Bell className="h-8 w-8 text-gray-300" />
                    <p>No new notifications</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {notifications.map((notif, idx) => {
                      const id = notif.id || notif.invoiceId
                      const isRead = readIds.has(id)
                      
                      return (
                        <div 
                          key={idx} 
                          className={`p-4 transition-colors cursor-pointer flex gap-3 ${isRead ? 'bg-white hover:bg-gray-50' : 'bg-blue-50/50 hover:bg-blue-50'}`}
                          onClick={() => {
                            markAsRead(id)
                            setShowDropdown(false)
                            router.push(role === 'member' ? '/member/payments' : '/officer/violations')
                          }}
                        >
                          <div className="mt-0.5 shrink-0 relative">
                            {role === 'member' ? (
                              <div className={`h-8 w-8 rounded-full flex items-center justify-center ${isRead ? 'bg-gray-100 text-gray-500' : 'bg-red-100 text-red-600'}`}>
                                <AlertCircle className="h-4 w-4" />
                              </div>
                            ) : notif.type === 'payment_received' ? (
                              <div className={`h-8 w-8 rounded-full flex items-center justify-center ${isRead ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-600'}`}>
                                <CheckCircle2 className="h-4 w-4" />
                              </div>
                            ) : (
                              <div className={`h-8 w-8 rounded-full flex items-center justify-center ${isRead ? 'bg-gray-100 text-gray-500' : 'bg-blue-100 text-blue-600'}`}>
                                <FileText className="h-4 w-4" />
                              </div>
                            )}
                            {!isRead && (
                              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-blue-500 border-2 border-white"></span>
                            )}
                          </div>
                          <div className="flex-1 space-y-1">
                            <p className={`text-sm leading-tight ${isRead ? 'font-medium text-gray-600' : 'font-semibold text-gray-900'}`}>
                              {role === 'member' 
                                ? `Action Required: Unpaid Invoice ${notif.invoiceId}` 
                                : notif.type === 'payment_received' 
                                  ? `Payment Received: ${notif.licensePlate}` 
                                  : `New Violation: ${notif.licensePlate}`}
                            </p>
                            <p className="text-xs text-gray-500 line-clamp-2">
                              {role === 'member'
                                ? `You have a pending fine of Rp ${notif.fineAmount?.toLocaleString()} for ${notif.violationType?.replace('_', ' ')}.`
                                : notif.type === 'payment_received'
                                  ? `Invoice ${notif.invoiceId} of Rp ${notif.fineAmount?.toLocaleString()} has been paid.`
                                  : `A ${notif.violationType?.replace('_', ' ')} violation was issued.`}
                            </p>
                            <p className="text-[10px] text-gray-400 font-medium">
                              {new Date(notif.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
              <div className="border-t p-2">
                <button 
                  onClick={() => {
                    setShowDropdown(false);
                    router.push(role === 'member' ? '/member/payments' : '/officer/violations');
                  }}
                  className="w-full text-center text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 py-2 rounded-lg transition-colors"
                >
                  View All Activity
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div className="h-6 w-px bg-gray-200 hidden md:block"></div>
        
        <button 
          onClick={logout}
          className="flex items-center gap-2 px-2 py-1 md:px-3 md:py-2 text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="hidden md:inline-block">Logout</span>
        </button>
      </div>
    </header>
  )
}
