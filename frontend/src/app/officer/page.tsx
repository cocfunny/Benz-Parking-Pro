"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchViolations, fetchActiveRule } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, DollarSign, FileWarning } from "lucide-react";

export default function OfficerDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({
    todayViolations: 0,
    outstandingFines: 0,
    paidToday: 0,
    activeRuleVersion: 0,
  });
  const [violations, setViolations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token || role !== "officer") {
      router.push("/");
      return;
    }

    loadDashboardData();
  }, [router]);

  const loadDashboardData = async () => {
    try {
      const [violations, rule] = await Promise.all([
        fetchViolations(),
        fetchActiveRule()
      ]);

      const today = new Date().toDateString();
      
      let todayCount = 0;
      let outstanding = 0;
      let paidTodaySum = 0;

      violations.forEach((v: any) => {
        const isToday = new Date(v.timestamp).toDateString() === today;
        if (isToday) todayCount++;
        if (v.status === "UNPAID") {
          outstanding += v.fineAmount;
        } else if (v.status === "PAID" && isToday) { // simplistic assumption for "paid today"
          paidTodaySum += v.fineAmount;
        }
      });

      setStats({
        todayViolations: todayCount,
        outstandingFines: outstanding,
        paidToday: paidTodaySum,
        activeRuleVersion: rule.version || 0,
      });
      setViolations(violations);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard Overview</h2>
        <p className="text-gray-500">Welcome back, Officer. Here's what's happening today.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Violations</CardTitle>
            <FileWarning className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayViolations}</div>
            <p className="text-xs text-gray-500">Tickets issued today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding Fines</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rp {stats.outstandingFines.toLocaleString()}</div>
            <p className="text-xs text-gray-500">Total unpaid revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Today</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rp {stats.paidToday.toLocaleString()}</div>
            <p className="text-xs text-gray-500">Revenue collected today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Rule Version</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">v{stats.activeRuleVersion}</div>
            <p className="text-xs text-gray-500">Currently enforced policy</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Violations</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-gray-200 rounded-full animate-pulse" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-1/3 bg-gray-200 rounded animate-pulse" />
                      <div className="h-3 w-1/4 bg-gray-200 rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {violations.slice(0, 5).map((v) => (
                  <div key={v.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium capitalize">{v.violationType.replace("_", " ")}</p>
                      <p className="text-sm text-gray-500">{new Date(v.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">Rp {v.fineAmount?.toLocaleString()}</p>
                      <span className={`text-xs px-2 py-1 rounded-full ${v.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                        {v.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-gray-200 rounded-full animate-pulse" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-1/3 bg-gray-200 rounded animate-pulse" />
                      <div className="h-3 w-1/4 bg-gray-200 rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {violations.filter(v => v.invoiceId && v.status === "PAID").slice(0, 5).map((v) => (
                  <div key={v.invoiceId} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium text-blue-600">{v.invoiceId}</p>
                      <p className="text-sm text-gray-500">{new Date(v.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">+Rp {v.fineAmount?.toLocaleString()}</p>
                      <p className="text-xs text-gray-500">{v.licensePlate}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
