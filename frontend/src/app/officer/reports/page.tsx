"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchViolations } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChartContainer } from "@/components/ui/ChartContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { AlertCircle, CheckCircle2, FileWarning, DollarSign, Download } from "lucide-react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

export default function OfficerReports() {
  const [violations, setViolations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  useEffect(() => {
    setDateFilter(new Date().toISOString().split('T')[0]);
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await fetchViolations();
      setViolations(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const filteredViolations = useMemo(() => {
    return violations.filter(v => {
      if (typeFilter !== "ALL" && v.violationType !== typeFilter) return false;
      if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
      if (dateFilter) {
        const vDate = new Date(v.timestamp).toISOString().split('T')[0];
        if (vDate !== dateFilter) return false;
      }
      return true;
    });
  }, [violations, typeFilter, statusFilter, dateFilter]);

  // Derived KPIs
  const stats = useMemo(() => {
    let totalRevenue = 0;
    let outstandingFines = 0;
    let paidCount = 0;
    
    filteredViolations.forEach(v => {
      if (v.status === "PAID") {
        totalRevenue += v.fineAmount || 0;
        paidCount++;
      } else {
        outstandingFines += v.fineAmount || 0;
      }
    });

    return {
      totalViolations: filteredViolations.length,
      totalRevenue,
      outstandingFines,
      successRate: filteredViolations.length > 0 ? Math.round((paidCount / filteredViolations.length) * 100) : 0
    };
  }, [filteredViolations]);

  // Chart Data Processing
  const { trendData, typeData, statusData, revenueData } = useMemo(() => {
    const trendMap = new Map();
    const typeMap = new Map();
    const statusMap = new Map([["PAID", 0], ["UNPAID", 0], ["FAILED", 0]]);
    const revenueMap = new Map();

    filteredViolations.forEach(v => {
      // Dates
      const dateStr = new Date(v.timestamp).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", month: 'short', day: 'numeric' });
      
      // Trend
      trendMap.set(dateStr, (trendMap.get(dateStr) || 0) + 1);
      
      // Revenue
      if (v.status === "PAID") {
        revenueMap.set(dateStr, (revenueMap.get(dateStr) || 0) + (v.fineAmount || 0));
      } else {
        if (!revenueMap.has(dateStr)) revenueMap.set(dateStr, 0); // ensure date exists
      }

      // Type
      const typeLabel = v.violationType.replace("_", " ");
      typeMap.set(typeLabel, (typeMap.get(typeLabel) || 0) + 1);

      // Status
      statusMap.set(v.status, (statusMap.get(v.status) || 0) + 1);
    });

    // Sort dates
    const sortedDates = Array.from(trendMap.keys()).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    return {
      trendData: sortedDates.map(d => ({ date: d, count: trendMap.get(d) })),
      revenueData: sortedDates.map(d => ({ date: d, revenue: revenueMap.get(d) })),
      typeData: Array.from(typeMap.entries()).map(([name, value]) => ({ name, value })),
      statusData: Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }))
    };
  }, [filteredViolations]);

  const COLORS = {
    PAID: '#22c55e',
    UNPAID: '#f97316',
    FAILED: '#ef4444',
  };

  const TYPE_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b'];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-[300px] rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Reports & Analytics</h2>
          <p className="text-gray-500">Operational dashboard and performance metrics.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row gap-4">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-gray-500">Date Range (Day)</label>
            <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-gray-500">Violation Type</label>
            <select 
              className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">All Types</option>
              <option value="expired_meter">Expired Meter</option>
              <option value="no_parking_zone">No Parking Zone</option>
              <option value="blocking_hydrant">Blocking Hydrant</option>
              <option value="disabled_spot">Disabled Spot</option>
            </select>
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-gray-500">Payment Status</label>
            <select 
              className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Violations</CardTitle>
            <FileWarning className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalViolations}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rp {stats.totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding Fines</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rp {stats.outstandingFines.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.successRate}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Violation Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer height={300}>
              <LineChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} dot={false} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer height={300}>
              <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(val) => `Rp ${val / 1000}k`} />
                <Tooltip formatter={(value: any) => [`Rp ${Number(value).toLocaleString()}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#22c55e" fill="#22c55e" fillOpacity={0.2} />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Violation Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer height={300}>
              <PieChart>
                <Pie
                  data={typeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {typeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#ccc'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="hidden md:block rounded-md border overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 border-b whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">License Plate</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Fine Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredViolations.map((v) => (
                  <tr key={v.id} className="border-b last:border-0 hover:bg-gray-50/50 whitespace-nowrap">
                    <td className="px-4 py-3 text-gray-600">{new Date(v.timestamp).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</td>
                    <td className="px-4 py-3 font-medium">{v.licensePlate}</td>
                    <td className="px-4 py-3 capitalize">{v.violationType.replace("_", " ")}</td>
                    <td className="px-4 py-3">Rp {v.fineAmount?.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <Badge variant={v.status === "PAID" ? "success" : "warning"}>{v.status}</Badge>
                    </td>
                  </tr>
                ))}
                {filteredViolations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">No records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Mobile Cards (simplified) */}
          <div className="md:hidden flex flex-col space-y-4">
            {filteredViolations.map((v) => (
              <div key={v.id} className="bg-white border rounded-lg p-4 shadow-sm flex flex-col gap-2">
                <div className="flex justify-between">
                  <span className="font-semibold">{v.licensePlate}</span>
                  <Badge variant={v.status === "PAID" ? "success" : "warning"}>{v.status}</Badge>
                </div>
                <div className="text-sm text-gray-600 capitalize">{v.violationType.replace("_", " ")}</div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">{new Date(v.timestamp).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</span>
                  <span className="font-bold">Rp {v.fineAmount?.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Button(props: any) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 ${props.className || ''}`}
    />
  )
}
