"use client";

import { useEffect, useState } from "react";
import { fetchViolations } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export default function MemberViolations() {
  const [violations, setViolations] = useState<any[]>([]);
  const [selectedViolation, setSelectedViolation] = useState<any | null>(null);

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

  const getPhotoUrl = (url: string) => {
    if (!url) return null;
    // The DB stores internal docker network URL minio:9000. For client browser, it must be localhost:9000
    return url.replace("minio:9000", "localhost:9000");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">My Violations</h2>
        <p className="text-gray-500">Detailed records of your parking violations.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {violations.map((v) => (
          <Card key={v.id} className="overflow-hidden">
            <div className="aspect-video w-full bg-gray-100 relative">
              {v.photoUrl ? (
                <img
                  src={getPhotoUrl(v.photoUrl) as string}
                  alt="Violation Evidence"
                  className="object-cover w-full h-full"
                />
              ) : (
                <div className="flex items-center justify-center w-full h-full text-gray-400">
                  No Photo
                </div>
              )}
              <div className="absolute top-2 right-2">
                <Badge variant={v.status === "PAID" ? "success" : "warning"}>{v.status}</Badge>
              </div>
            </div>
            <CardHeader className="pb-3">
              <CardTitle className="capitalize text-lg">{v.violationType.replace("_", " ")}</CardTitle>
              <p className="text-sm text-gray-500">{new Date(v.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-gray-700">Fine Amount:</span>
                <span className="font-bold text-red-600">Rp {v.fineAmount?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm mt-1">
                <span className="text-gray-500">Rule Version:</span>
                <span className="text-gray-700">v{v.ruleVersion}</span>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full cursor-pointer" onClick={() => setSelectedViolation(v)}>
                View Details
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {violations.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed">
          <p className="text-gray-500">You have no recorded violations.</p>
        </div>
      )}

      {selectedViolation && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedViolation(null)}
          title="Violation Details"
        >
          <div className="space-y-4">
            {selectedViolation.photoUrl && (
              <div className="aspect-video w-full bg-gray-100 rounded-md overflow-hidden relative">
                <img
                  src={getPhotoUrl(selectedViolation.photoUrl) as string}
                  alt="Evidence"
                  className="object-cover w-full h-full"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 mb-1">Violation Type</p>
                <p className="font-semibold capitalize">{selectedViolation.violationType.replace("_", " ")}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Status</p>
                <Badge variant={selectedViolation.status === "PAID" ? "success" : "warning"}>{selectedViolation.status}</Badge>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500 mb-1">Location</p>
                <p className="font-medium text-gray-900">{selectedViolation.location || "N/A"}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Timestamp</p>
                <p className="font-medium text-gray-900">{new Date(selectedViolation.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Invoice ID</p>
                <p className="font-medium text-gray-900">{selectedViolation.invoiceId}</p>
              </div>
            </div>

            <div className="pt-4 border-t">
              <h4 className="font-semibold text-gray-900 mb-3">Fine Breakdown</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Base Amount</span>
                  <span className="font-medium">Rp {selectedViolation.baseAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Time Multiplier</span>
                  <span className="font-medium">x{selectedViolation.timeMultiplier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Repeat Multiplier</span>
                  <span className="font-medium">x{selectedViolation.repeatMultiplier}</span>
                </div>
                <div className="flex justify-between border-t pt-2 mt-2">
                  <span className="font-semibold text-gray-900">Total Fine</span>
                  <span className="font-bold text-red-600">Rp {selectedViolation.fineAmount?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button className="w-full cursor-pointer sm:w-auto min-h-[44px]" onClick={() => setSelectedViolation(null)}>Close</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
