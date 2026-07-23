"use client";

import { useEffect, useState } from "react";
import { fetchViolations } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, FileText } from "lucide-react";

export default function OfficerTransactions() {
  const [violations, setViolations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTx, setSelectedTx] = useState<any | null>(null);

  useEffect(() => {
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

  const transactions = violations.filter(v => v.invoiceId);
  
  const filteredTransactions = transactions.filter(v => 
    v.invoiceId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.licensePlate?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
        <p className="text-gray-500">View and track all invoice payments.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Invoice Ledger</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search Invoice or Plate..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Desktop/Tablet View */}
          <div className="hidden md:block rounded-md border overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 border-b whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3 font-medium">Invoice ID</th>
                  <th className="px-4 py-3 font-medium">License Plate</th>
                  <th className="px-4 py-3 font-medium">Date Issued</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Payment Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((v) => (
                  <tr 
                    key={v.invoiceId} 
                    className="border-b last:border-0 hover:bg-gray-50/50 cursor-pointer whitespace-nowrap"
                    onClick={() => setSelectedTx(v)}
                  >
                    <td className="px-4 py-3 font-medium text-blue-600 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {v.invoiceId}
                    </td>
                    <td className="px-4 py-3 font-medium">{v.licensePlate || "N/A"}</td>
                    <td className="px-4 py-3 text-gray-600">{new Date(v.timestamp).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</td>
                    <td className="px-4 py-3">Rp {v.fineAmount?.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <Badge variant={v.status === "PAID" ? "success" : "warning"}>
                        {v.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {filteredTransactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile View */}
          <div className="md:hidden flex flex-col space-y-4">
            {filteredTransactions.map((v) => (
              <div 
                key={v.invoiceId} 
                className="bg-white border rounded-lg p-4 shadow-sm flex flex-col gap-3 cursor-pointer"
                onClick={() => setSelectedTx(v)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-blue-600 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {v.invoiceId}
                    </p>
                    <p className="text-sm font-medium text-gray-900 mt-1">{v.licensePlate || "N/A"}</p>
                  </div>
                  <Badge variant={v.status === "PAID" ? "success" : "warning"}>
                    {v.status}
                  </Badge>
                </div>
                <div className="flex justify-between items-end pt-2 border-t">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Date Issued</p>
                    <p className="text-sm">{new Date(v.timestamp).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-1">Amount</p>
                    <p className="font-bold text-gray-900">Rp {v.fineAmount?.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ))}
            {filteredTransactions.length === 0 && (
              <div className="py-8 text-center text-gray-500 border border-dashed rounded-lg">
                No transactions found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Transaction Detail Modal */}
      <Modal isOpen={!!selectedTx} onClose={() => setSelectedTx(null)} title="Transaction Details">
        {selectedTx && (
          <div className="space-y-6">
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <p className="text-sm text-gray-500">Invoice ID</p>
                <p className="font-bold text-lg text-gray-900">{selectedTx.invoiceId}</p>
              </div>
              <Badge variant={selectedTx.status === "PAID" ? "success" : "warning"} className="text-sm px-3 py-1">
                {selectedTx.status}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">License Plate</p>
                <p className="font-medium">{selectedTx.licensePlate}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Date Issued</p>
                <p className="font-medium">{new Date(selectedTx.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              </div>
              <div className="col-span-2 border-t pt-3 mt-1">
                <p className="text-xs font-medium text-gray-500 mb-1">Violation Type</p>
                <p className="font-medium capitalize">{selectedTx.violationType.replace("_", " ")}</p>
              </div>
              <div className="col-span-2 border-t pt-3 mt-1">
                <p className="text-xs font-medium text-gray-500 mb-2">Rule Snapshot</p>
                <div className="bg-gray-50 p-3 rounded-md border text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Version Applied</span>
                    <span>v{selectedTx.ruleVersion || 1}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1 mt-1 font-bold">
                    <span>Total Fine</span>
                    <span className="text-red-600">Rp {selectedTx.fineAmount?.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t">
              <Button onClick={() => setSelectedTx(null)} className="min-h-[44px]">
                Close Details
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
