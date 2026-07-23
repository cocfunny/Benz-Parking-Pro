"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchViolations, fetchMembers } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export default function OfficerMembers() {
  const [violations, setViolations] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadViolations();
  }, []);

  const loadViolations = async () => {
    try {
      const [violationsData, membersData] = await Promise.all([
        fetchViolations(),
        fetchMembers()
      ]);
      setViolations(violationsData);
      setUsers(membersData);
    } catch (error) {
      console.error(error);
    }
  };

  const members = useMemo(() => {
    const map = new Map<string, { username: string, plate: string; outstanding: number; paid: number; totalViolations: number }>();
    
    // First, add all members from the users table
    users.forEach(u => {
      if (u.licensePlate) {
        map.set(u.licensePlate, { 
          username: u.username, 
          plate: u.licensePlate, 
          outstanding: 0, 
          paid: 0, 
          totalViolations: 0 
        });
      }
    });

    // Then, aggregate their violations
    violations.forEach(v => {
      const plate = v.licensePlate || "Unknown Plate";
      const existing = map.get(plate) || { username: "Unknown", plate, outstanding: 0, paid: 0, totalViolations: 0 };
      
      existing.totalViolations += 1;
      if (v.status === "UNPAID") {
        existing.outstanding += v.fineAmount;
      } else {
        existing.paid += v.fineAmount;
      }
      
      map.set(plate, existing);
    });

    return Array.from(map.values());
  }, [violations, users]);

  const filteredMembers = members.filter(m => 
    m.plate.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Members Directory</h2>
        <p className="text-gray-500">Overview of all registered vehicles and their fine balances.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Vehicle & Member Balances</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search Plate..."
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
                  <th className="px-4 py-3 font-medium">Username</th>
                  <th className="px-4 py-3 font-medium">License Plate</th>
                  <th className="px-4 py-3 font-medium">Total Violations</th>
                  <th className="px-4 py-3 font-medium text-red-600">Outstanding Balance</th>
                  <th className="px-4 py-3 font-medium text-green-600">Total Paid</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m, idx) => (
                  <tr key={idx} className="border-b last:border-0 hover:bg-gray-50/50 whitespace-nowrap">
                    <td className="px-4 py-3 font-medium text-gray-900">{m.username}</td>
                    <td className="px-4 py-3 font-bold text-gray-900">{m.plate}</td>
                    <td className="px-4 py-3 text-gray-600">{m.totalViolations} Tickets</td>
                    <td className="px-4 py-3 font-medium text-red-600">Rp {m.outstanding.toLocaleString()}</td>
                    <td className="px-4 py-3 font-medium text-green-600">Rp {m.paid.toLocaleString()}</td>
                  </tr>
                ))}
                {filteredMembers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No members found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile View */}
          <div className="md:hidden flex flex-col space-y-4">
            {filteredMembers.map((m, idx) => (
              <div key={idx} className="bg-white border rounded-lg p-4 shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-start border-b pb-2">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Username</p>
                    <p className="font-semibold text-gray-900">{m.username}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-1">License Plate</p>
                    <p className="font-bold text-blue-600">{m.plate}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm pt-1">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Violations</p>
                    <p className="font-medium text-gray-900">{m.totalViolations}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Total Paid</p>
                    <p className="font-medium text-green-600">Rp {m.paid.toLocaleString()}</p>
                  </div>
                </div>
                <div className="pt-2 border-t">
                  <p className="text-xs text-gray-500 mb-1">Outstanding Balance</p>
                  <p className="font-bold text-red-600 text-lg">Rp {m.outstanding.toLocaleString()}</p>
                </div>
              </div>
            ))}
            {filteredMembers.length === 0 && (
              <div className="py-8 text-center text-gray-500 border border-dashed rounded-lg">
                No members found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
