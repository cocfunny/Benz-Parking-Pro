export const API_BASE_URL = "http://localhost:3000/api"

export async function fetchViolations(licensePlate = "") {
  const token = localStorage.getItem("token")
  const url = licensePlate 
    ? `${API_BASE_URL}/violations?licensePlate=${licensePlate}` 
    : `${API_BASE_URL}/violations`
    
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error("Failed to fetch violations")
  return res.json()
}

export async function fetchActiveRule() {
  const token = localStorage.getItem("token")
  const res = await fetch(`${API_BASE_URL}/rules/current`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error("Failed to fetch rules")
  return res.json()
}

export async function fetchMembers() {
  const token = localStorage.getItem("token")
  const res = await fetch(`${API_BASE_URL}/members`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error("Failed to fetch members")
  return res.json()
}

