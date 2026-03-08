'use client';

import { useEffect, useState } from 'react';
import {
  getIncomeVsTax,
  getDeductionBreakdown,
  getTaxSavingsPotential,
} from '@/services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const COLORS = ['#0f766e', '#0d9488', '#14b8a6', '#2dd4bf'];

export default function DashboardPage() {
  const [incomeTax, setIncomeTax] = useState<{ income: number[]; tax: number[]; labels: string[] } | null>(null);
  const [breakdown, setBreakdown] = useState<{ name: string; amount: number }[]>([]);
  const [savings, setSavings] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userId = 'default';
    Promise.all([
      getIncomeVsTax(userId),
      getDeductionBreakdown(userId),
      getTaxSavingsPotential(userId),
    ])
      .then(([a, b, c]) => {
        setIncomeTax(a);
        setBreakdown(b.breakdown || []);
        setSavings(c);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Loading…</p>;

  const barData = incomeTax?.income?.length
    ? incomeTax.labels.map((label, i) => ({
        name: label,
        income: incomeTax.income[i] ?? 0,
        tax: incomeTax.tax[i] ?? 0,
      }))
    : [];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-brand-dark">Tax Dashboard</h1>

      {barData.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 font-medium text-slate-700">Income vs Tax</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="income" fill={COLORS[0]} name="Income (₹)" />
              <Bar dataKey="tax" fill={COLORS[1]} name="Tax (₹)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {breakdown.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 font-medium text-slate-700">Deduction Breakdown</h2>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={breakdown}
                dataKey="amount"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {breakdown.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {savings && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-medium text-slate-700">Tax Savings Potential</h2>
          <p className="text-slate-600">{String(savings.message ?? '')}</p>
          {savings.potential_tax_save != null && (
            <p className="mt-2 font-medium text-brand-primary">
              Potential savings: ₹{Number(savings.potential_tax_save).toLocaleString()}
            </p>
          )}
        </div>
      )}

      {!incomeTax?.income?.length && breakdown.length === 0 && !savings?.message && (
        <p className="text-slate-500">Add income and investments in Profile to see insights.</p>
      )}
    </div>
  );
}
