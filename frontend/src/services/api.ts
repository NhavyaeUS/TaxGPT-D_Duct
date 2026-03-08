const API_BASE = typeof window !== 'undefined' ? '/api' : 'http://localhost:8000';

export type ChatResponse = {
  answer: string;
  sources: string[];
  confidence: number;
  context_used?: string[] | null;
};

export async function askChat(question: string, userId = 'default'): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat/ask?question=${encodeURIComponent(question)}&user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function askChatPost(question: string, userId = 'default'): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, user_id: userId }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getProfile(userId = 'default') {
  const res = await fetch(`${API_BASE}/profile?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function updateProfile(userId: string, data: Record<string, unknown>) {
  const res = await fetch(`${API_BASE}/profile?user_id=${encodeURIComponent(userId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getDeductions(userId = 'default') {
  const res = await fetch(`${API_BASE}/deductions/potential?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getCompliance(userId = 'default') {
  const res = await fetch(`${API_BASE}/compliance/status?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getIncomeVsTax(userId = 'default') {
  const res = await fetch(`${API_BASE}/insights/income-vs-tax?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getDeductionBreakdown(userId = 'default') {
  const res = await fetch(`${API_BASE}/insights/deduction-breakdown?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getTaxSavingsPotential(userId = 'default') {
  const res = await fetch(`${API_BASE}/insights/tax-savings-potential?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function uploadDocument(file: File, userId?: string) {
  const form = new FormData();
  form.append('file', file);
  const url = userId ? `${API_BASE}/documents/upload?user_id=${encodeURIComponent(userId)}` : `${API_BASE}/documents/upload`;
  const res = await fetch(url, { method: 'POST', body: form });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
