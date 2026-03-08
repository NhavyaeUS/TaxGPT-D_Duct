'use client';

import { useEffect, useState } from 'react';
import { getCompliance } from '@/services/api';

export default function CompliancePage() {
  const [status, setStatus] = useState<{
    checklist?: { id: string; label: string; category: string; required: boolean }[];
    upcoming_deadlines?: { name: string; typical_month: number; description: string }[];
  } | null>(null);

  useEffect(() => {
    getCompliance('default').then(setStatus);
  }, []);

  if (!status) return <p className="text-slate-500">Loading…</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-brand-dark">Compliance Tracker</h1>

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-medium text-slate-700">Document checklist</h2>
        <ul className="space-y-2">
          {(status.checklist || []).map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <input type="checkbox" className="rounded border-slate-300" />
              <span>{item.label}</span>
              {item.required && <span className="text-xs text-slate-500">(required)</span>}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-medium text-slate-700">Upcoming deadlines</h2>
        <ul className="space-y-2">
          {(status.upcoming_deadlines || []).map((d, i) => (
            <li key={i} className="flex justify-between text-sm">
              <span>{d.name}</span>
              <span className="text-slate-500">Month {d.typical_month}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
