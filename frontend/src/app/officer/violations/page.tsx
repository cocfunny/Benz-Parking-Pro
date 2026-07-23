"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchViolations, fetchActiveRule, API_BASE_URL } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Search, Plus, Filter, Info } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export default function OfficerViolations() {
  const [violations, setViolations] = useState<any[]>([]);
  const [activeRule, setActiveRule] = useState<any>(null);
  
  // Table Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showToast } = useToast();

  // Form state
  const [licensePlate, setLicensePlate] = useState("");
  const [violationType, setViolationType] = useState("expired_meter");
  const [location, setLocation] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [vData, rData] = await Promise.all([fetchViolations(), fetchActiveRule()]);
      setViolations(vData);
      setActiveRule(rData);
    } catch (error) {
      console.error(error);
    }
  };

  const filteredViolations = violations.filter(v => {
    if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
    const matchesSearch = v.invoiceId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.licensePlate?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.violationType?.toLowerCase().includes(searchTerm.toLowerCase());
    if (searchTerm && !matchesSearch) return false;
    return true;
  });

  // Estimated Fine Calculation
  const estimatedFine = useMemo(() => {
    if (!activeRule || !licensePlate) return null;

    let base = 0;
    if (violationType === "expired_meter") base = activeRule.baseExpiredMeter || 0;
    else if (violationType === "no_parking_zone") base = activeRule.baseNoParking || 0;
    else if (violationType === "blocking_hydrant") base = activeRule.baseBlockingHydrant || 0;
    else if (violationType === "disabled_spot") base = activeRule.baseDisabledSpot || 0;
    // Time multiplier (Enforce Asia/Jakarta GMT+7)
    const nowStr = new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" });
    const hour = new Date(nowStr).getHours();
    const isNight = hour >= 22 || hour < 6;
    const timeMult = isNight ? (activeRule.timeMultiplierNight || 1) : (activeRule.timeMultiplierDay || 1);

    // Repeat multiplier
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    
    const repeatCount = violations.filter(v => 
      v.licensePlate === licensePlate && 
      v.status === "UNPAID" &&
      new Date(v.timestamp) >= ninetyDaysAgo
    ).length;
    
    let repeatMult = activeRule.repeatMultiplier0 || 1.0;
    if (repeatCount === 1) repeatMult = activeRule.repeatMultiplier1 || 1.0;
    else if (repeatCount >= 2) repeatMult = activeRule.repeatMultiplier2Plus || 1.0;

    return {
      base,
      timeMult,
      repeatMult,
      total: base * timeMult * repeatMult
    };
  }, [licensePlate, violationType, activeRule, violations]);

  const submitViolation = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("licensePlate", licensePlate);
    formData.append("violationType", violationType);
    formData.append("location", location);
    formData.append("timestamp", new Date().toISOString());
    if (photo) {
      formData.append("photo", photo);
    }

    const res = await fetch(`${API_BASE_URL}/violations`, {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: formData,
    });

    if (res.ok) {
      showToast("Violation submitted successfully!", "success");
      setLicensePlate("");
      setLocation("");
      setPhoto(null);
      setIsModalOpen(false);
      loadData();
    } else {
      showToast("Failed to submit violation", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Violations</h2>
          <p className="text-gray-500">Manage all parking violations and issue new tickets.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Issue Violation
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle>All Violations</CardTitle>
            <div className="flex flex-col sm:flex-row gap-3">
              <select 
                className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="UNPAID">Unpaid</option>
              </select>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  type="text"
                  placeholder="Search plate or type..."
                  className="pl-9 w-full sm:w-64"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Desktop/Tablet View */}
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
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">No violations found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile View */}
          <div className="md:hidden flex flex-col space-y-4">
            {filteredViolations.map((v) => (
              <div key={v.id} className="bg-white border rounded-lg p-4 shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">{new Date(v.timestamp).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
                    <p className="font-semibold text-gray-900">{v.licensePlate}</p>
                  </div>
                  <Badge variant={v.status === "PAID" ? "success" : "warning"}>{v.status}</Badge>
                </div>
                <div className="flex justify-between items-end pt-2 border-t">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Type</p>
                    <p className="font-medium capitalize text-sm">{v.violationType.replace("_", " ")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-1">Fine Amount</p>
                    <p className="font-bold text-red-600">Rp {v.fineAmount?.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ))}
            {filteredViolations.length === 0 && (
              <div className="py-8 text-center text-gray-500 border border-dashed rounded-lg">
                No violations found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Issue New Violation">
        <form onSubmit={submitViolation} className="space-y-6">
          
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 border-b pb-2">Violation Information</h3>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">License Plate</label>
              <Input 
                required
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                placeholder="e.g. B 1234 XYZ"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Violation Type</label>
              <select 
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={violationType}
                onChange={(e) => setViolationType(e.target.value)}
              >
                <option value="expired_meter">Expired Meter</option>
                <option value="no_parking_zone">No Parking Zone</option>
                <option value="blocking_hydrant">Blocking Hydrant</option>
                <option value="disabled_spot">Disabled Spot</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Location</label>
              <Input 
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Sudirman St."
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 border-b pb-2">Evidence</h3>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Photo Upload</label>
              <Input 
                type="file" 
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          {estimatedFine && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3">
                <Info className="h-4 w-4 text-blue-500" />
                Estimated Fine Preview
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Base Amount</span>
                  <span>Rp {estimatedFine.base.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Time Multiplier</span>
                  <span>x{estimatedFine.timeMult}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Repeat Multiplier</span>
                  <span>x{estimatedFine.repeatMult}</span>
                </div>
                <div className="flex justify-between pt-2 border-t font-semibold mt-2">
                  <span>Estimated Total</span>
                  <span className="text-red-600">Rp {estimatedFine.total.toLocaleString()}</span>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-3 italic leading-tight">
                *Final amount will be calculated by the system upon submission to account for timezone differences and potential concurrent violations.
              </p>
            </div>
          )}
          
          <div className="pt-2 flex flex-col-reverse md:flex-row justify-end gap-3">
            <Button type="button" variant="outline" className="min-h-[44px]" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Submit Violation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
