"use client";

import { useEffect, useState } from "react";
import { fetchActiveRule, API_BASE_URL } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/skeleton";

export default function OfficerRules() {
  const [rules, setRules] = useState<any>({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");
  const { showToast } = useToast();

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    try {
      const data = await fetchActiveRule();
      setRules(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRuleChange = (key: string, value: string) => {
    setRules({ ...rules, [key]: parseFloat(value) || 0 });
  };

  const updateRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE_URL}/rules`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(rules),
    });

    if (res.ok) {
      showToast("Rules updated successfully!", "success");
      setIsEditing(false);
      loadRules();
    } else {
      showToast("Failed to update rules", "error");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Fine Rules</h2>
        <p className="text-gray-500">Configure base amounts and multipliers for violations.</p>
      </div>

      <div className="flex border-b">
        <button
          className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${activeTab === "active" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          onClick={() => setActiveTab("active")}
        >
          Active Rule Configuration
        </button>
        <button
          className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${activeTab === "history" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          onClick={() => setActiveTab("history")}
        >
          Rule History
        </button>
      </div>

      {activeTab === "active" ? (
        <Card className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Current Formula</CardTitle>
                <CardDescription>Version {rules.version || 1}</CardDescription>
              </div>
              <Badge variant="active" className="bg-green-100 text-green-700 hover:bg-green-100">
                Active
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={updateRules} className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 border-b pb-2">Base Amounts (Rp)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Expired Meter</label>
                    <Input
                      type="number"
                      disabled={!isEditing}
                      value={rules.baseExpiredMeter || 0}
                      onChange={(e) => handleRuleChange("baseExpiredMeter", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">No Parking Zone</label>
                    <Input
                      type="number"
                      disabled={!isEditing}
                      value={rules.baseNoParking || 0}
                      onChange={(e) => handleRuleChange("baseNoParking", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Blocking Hydrant</label>
                    <Input
                      type="number"
                      disabled={!isEditing}
                      value={rules.baseBlockingHydrant || 0}
                      onChange={(e) => handleRuleChange("baseBlockingHydrant", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Disabled Spot</label>
                    <Input
                      type="number"
                      disabled={!isEditing}
                      value={rules.baseDisabledSpot || 0}
                      onChange={(e) => handleRuleChange("baseDisabledSpot", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 border-b pb-2">Multipliers</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Time - Day (06:00 – 22:00)</label>
                    <Input
                      type="number" step="0.1"
                      disabled={!isEditing}
                      value={rules.timeMultiplierDay || 0}
                      onChange={(e) => handleRuleChange("timeMultiplierDay", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Time Night (22:00 – 06:00)</label>
                    <Input
                      type="number" step="0.1"
                      disabled={!isEditing}
                      value={rules.timeMultiplierNight || 0}
                      onChange={(e) => handleRuleChange("timeMultiplierNight", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Repeat (0 prior)</label>
                    <Input
                      type="number" step="0.1"
                      disabled={!isEditing}
                      value={rules.repeatMultiplier0 || 0}
                      onChange={(e) => handleRuleChange("repeatMultiplier0", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Repeat (1 prior)</label>
                    <Input
                      type="number" step="0.1"
                      disabled={!isEditing}
                      value={rules.repeatMultiplier1 || 0}
                      onChange={(e) => handleRuleChange("repeatMultiplier1", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">Repeat (2+ prior)</label>
                    <Input
                      type="number" step="0.1"
                      disabled={!isEditing}
                      value={rules.repeatMultiplier2Plus || 0}
                      onChange={(e) => handleRuleChange("repeatMultiplier2Plus", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-col-reverse md:flex-row justify-end gap-3 border-t">
                {isEditing ? (
                  <>
                    <Button type="button" variant="outline" className="min-h-[44px]" onClick={() => { setIsEditing(false); loadRules(); }}>
                      Cancel
                    </Button>
                    <Button type="submit" className="min-h-[44px]">
                      Publish New Version
                    </Button>
                  </>
                ) : (
                  <Button type="button" className="min-h-[44px] w-full md:w-auto" onClick={() => setIsEditing(true)}>
                    Edit Rules
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <CardHeader>
            <CardTitle>Rule History</CardTitle>
            <CardDescription>Previous versions of the rules.</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Desktop/Tablet View */}
            <div className="hidden md:block rounded-md border overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 border-b whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-3 font-medium">Version</th>
                    <th className="px-4 py-3 font-medium">Published Date</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b last:border-0 hover:bg-gray-50/50 whitespace-nowrap">
                    <td className="px-4 py-3 font-medium text-gray-900">v{rules.version || 1}</td>
                    <td className="px-4 py-3 text-gray-600">Now</td>
                    <td className="px-4 py-3"><Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge></td>
                    <td className="px-4 py-3">
                      <Button variant="outline" size="sm" onClick={() => setActiveTab("active")}>View</Button>
                    </td>
                  </tr>
                  {(rules.version || 1) > 1 && (
                    <tr className="border-b last:border-0 hover:bg-gray-50/50 whitespace-nowrap opacity-75">
                      <td className="px-4 py-3 font-medium text-gray-500">v{(rules.version || 2) - 1}</td>
                      <td className="px-4 py-3 text-gray-500">Previous</td>
                      <td className="px-4 py-3"><Badge variant="secondary">Archived</Badge></td>
                      <td className="px-4 py-3">
                        <Button variant="outline" size="sm" disabled>Archived</Button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile View */}
            <div className="md:hidden flex flex-col space-y-3">
              <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-900">v{rules.version || 1}</span>
                  <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge>
                </div>
                <div className="flex justify-between items-center pt-2 border-t text-sm">
                  <span className="text-gray-500">Now</span>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab("active")}>View</Button>
                </div>
              </div>
              {(rules.version || 1) > 1 && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 shadow-sm flex flex-col gap-3 opacity-70">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-500">v{(rules.version || 2) - 1}</span>
                    <Badge variant="secondary">Archived</Badge>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t text-sm">
                    <span className="text-gray-500">Previous</span>
                    <Button variant="outline" size="sm" disabled>Archived</Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
