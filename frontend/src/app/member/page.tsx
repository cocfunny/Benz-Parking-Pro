"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { fetchViolations } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CreditCard, Receipt, Wallet } from "lucide-react";

export default function MemberDashboard() {
  const router = useRouter();
  const [violations, setViolations] = useState<any[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token || role !== "member") {
      router.push("/");
      return;
    }

    loadDashboardData();
  }, [router]);

  const loadDashboardData = async () => {
    try {
      const plate = localStorage.getItem("licensePlate") || "";
      const data = await fetchViolations(plate);
      setViolations(data);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    }
  };

  const stats = useMemo(() => {
    let outstanding = 0;
    let pendingCount = 0;
    let totalPaid = 0;
    let totalViolations = violations.length;

    violations.forEach((v) => {
      if (v.status === "UNPAID") {
        outstanding += v.fineAmount;
        pendingCount++;
      } else if (v.status === "PAID") {
        totalPaid += v.fineAmount;
      }
    });

    return { outstanding, pendingCount, totalViolations, totalPaid };
  }, [violations]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome, Member</h2>
        <p className="text-gray-500">Here is your parking violation summary.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding Balance</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">Rp {stats.outstanding.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <Receipt className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Violations</CardTitle>
            <CheckCircleIcon className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalViolations}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Amount</CardTitle>
            <Wallet className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Rp {stats.totalPaid.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {violations.slice(0, 5).map((v) => (
              <div key={v.id} className="flex items-center">
                <span className="relative flex h-2 w-2 mr-4">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${v.status === 'PAID' ? 'bg-green-400' : 'bg-red-400'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${v.status === 'PAID' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {v.violationType.replace("_", " ")}
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(v.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                  </p>
                </div>
                <div className="ml-auto font-medium">
                  Rp {v.fineAmount?.toLocaleString()}
                </div>
              </div>
            ))}
            {violations.length === 0 && (
              <p className="text-sm text-gray-500">No recent activity.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CheckCircleIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  )
}
