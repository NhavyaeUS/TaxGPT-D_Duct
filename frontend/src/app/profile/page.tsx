'use client';

import { useEffect, useState } from 'react';
import { getProfile, updateProfile } from '@/services/api';

export default function ProfilePage() {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [income, setIncome] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [taxRegime, setTaxRegime] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getProfile('default').then((r) => {
      setProfile(r.profile || null);
      if (r.profile) {
        setIncome(String(r.profile.income ?? ''));
        setEmploymentType(String(r.profile.employment_type ?? ''));
        setTaxRegime(String(r.profile.tax_regime ?? ''));
      }
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const data: Record<string, unknown> = {};
    if (income !== '') data.income = parseFloat(income) || 0;
    if (employmentType) data.employment_type = employmentType;
    if (taxRegime) data.tax_regime = taxRegime;
    await updateProfile('default', data);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-dark">Financial Profile</h1>
      <p className="text-slate-600">Your profile is used for deduction suggestions and tax planning.</p>

      <form onSubmit={handleSave} className="max-w-md space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-slate-700">Annual income (₹)</label>
          <input
            type="number"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Employment type</label>
          <select
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary"
          >
            <option value="">Select</option>
            <option value="salaried">Salaried</option>
            <option value="self_employed">Self-employed</option>
            <option value="business">Business</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Tax regime</label>
          <select
            value={taxRegime}
            onChange={(e) => setTaxRegime(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary"
          >
            <option value="">Select</option>
            <option value="old">Old</option>
            <option value="new">New</option>
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-brand-primary px-4 py-2 text-white hover:bg-brand-secondary"
        >
          {saved ? 'Saved' : 'Save profile'}
        </button>
      </form>
    </div>
  );
}
