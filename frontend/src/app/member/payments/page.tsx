"use client";

import { useEffect, useState } from "react";
import { fetchViolations, API_BASE_URL } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export default function MemberPayments() {
  const [violations, setViolations] = useState<any[]>([]);
  const [paymentScenario, setPaymentScenario] = useState("success");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [confirmTx, setConfirmTx] = useState<any | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    loadViolations();
  }, []);

  const loadViolations = async () => {
    try {
      const plate = localStorage.getItem("licensePlate") || "";
      const data = await fetchViolations(plate);
      setViolations(data);
    } catch (error) {
      console.error(error);
    }
  };

  const pendingInvoices = violations.filter(v => v.status === "UNPAID");
  const paidInvoices = violations.filter(v => v.status === "PAID");

  const payFine = async () => {
    if (!confirmTx) return;
    setIsProcessing(true);
    
    try {
      const res = await fetch(`${API_BASE_URL}/payments/charge`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          invoice_id: confirmTx.invoiceId,
          amount: confirmTx.fineAmount,
          scenario: paymentScenario
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.status === "success") {
          showToast("Payment successful!", "success");
          // Wait 1 second to allow RabbitMQ event to be processed by violation-service
          setTimeout(() => {
            loadViolations();
            setIsProcessing(false);
            setConfirmTx(null);
          }, 1000);
        } else {
          showToast("Payment failed.", "error");
          setIsProcessing(false);
          setConfirmTx(null);
        }
      } else {
        showToast("Error processing payment.", "error");
        setIsProcessing(false);
        setConfirmTx(null);
      }
    } catch (err) {
      showToast("Network error.", "error");
      setIsProcessing(false);
      setConfirmTx(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Payments</h2>
        <p className="text-gray-500">Manage your pending invoices and view payment history.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
          <h3 className="text-lg font-semibold border-b pb-2">Pending Invoices</h3>
          {pendingInvoices.length === 0 && (
            <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed text-gray-500">
              No pending invoices.
            </div>
          )}
          
          {pendingInvoices.map(v => (
            <Card key={v.invoiceId} className="border-orange-200 bg-orange-50/50">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg text-gray-900">{v.invoiceId}</CardTitle>
                  <Badge variant="warning">Unpaid</Badge>
                </div>
                <p className="text-sm text-gray-500 capitalize">{v.violationType.replace("_", " ")}</p>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Fine Amount</p>
                    <p className="text-2xl font-bold text-gray-900">Rp {v.fineAmount?.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-gray-500 block text-right">Mock Scenario</label>
                    <select 
                      className="text-sm rounded border-gray-300 px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={paymentScenario}
                      onChange={(e) => setPaymentScenario(e.target.value)}
                    >
                      <option value="success">Success</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="bg-white rounded-b-xl border-t px-6 py-4">
                <Button 
                  className="w-full min-h-[44px]" 
                  onClick={() => setConfirmTx(v)}
                >
                  Pay Now
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="space-y-6">
          <h3 className="text-lg font-semibold border-b pb-2">Payment History</h3>
          <Card>
            <CardContent className="p-0">
              {/* Desktop/Tablet View */}
              <div className="hidden md:block rounded-md border overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-600 border-b whitespace-nowrap">
                    <tr>
                      <th className="px-4 py-3 font-medium">Invoice ID</th>
                      <th className="px-4 py-3 font-medium">Amount</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paidInvoices.map((v) => (
                      <tr key={v.invoiceId} className="border-b last:border-0 hover:bg-gray-50/50 whitespace-nowrap">
                        <td className="px-4 py-3 font-medium text-gray-900">{v.invoiceId}</td>
                        <td className="px-4 py-3 text-gray-600">Rp {v.fineAmount?.toLocaleString()}</td>
                        <td className="px-4 py-3"><Badge variant="success">Paid</Badge></td>
                      </tr>
                    ))}
                    {paidInvoices.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                          No payment history found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile View */}
              <div className="md:hidden flex flex-col divide-y">
                {paidInvoices.map((v) => (
                  <div key={v.invoiceId} className="p-4 flex justify-between items-center bg-white hover:bg-gray-50">
                    <div>
                      <p className="font-semibold text-gray-900">{v.invoiceId}</p>
                      <p className="text-sm text-gray-500 mt-1">Rp {v.fineAmount?.toLocaleString()}</p>
                    </div>
                    <Badge variant="success">Paid</Badge>
                  </div>
                ))}
                {paidInvoices.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    No payment history found.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <ConfirmDialog 
        isOpen={!!confirmTx} 
        onClose={() => setConfirmTx(null)} 
        onConfirm={payFine}
        title="Confirm Payment"
        isLoading={isProcessing}
        description={
          confirmTx ? (
            <div className="space-y-3 mt-4">
              <p>Are you sure you want to process this payment?</p>
              <div className="bg-gray-50 p-3 rounded-md border text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Invoice:</span>
                  <span className="font-semibold">{confirmTx.invoiceId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount:</span>
                  <span className="font-bold text-gray-900">Rp {confirmTx.fineAmount?.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
