'use client';

import { useState } from 'react';
import { uploadDocument } from '@/services/api';

export default function DocumentsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await uploadDocument(file, 'default');
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-dark">Document Upload</h1>
      <p className="text-slate-600">
        Upload receipts, insurance documents, or investment statements. We extract text and map to deduction categories.
      </p>

      <form onSubmit={handleUpload} className="flex flex-col gap-4">
        <input
          type="file"
          accept=".pdf,.txt,.html,.json,image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <button
          type="submit"
          disabled={!file || loading}
          className="w-fit rounded-lg bg-brand-primary px-4 py-2 text-white hover:bg-brand-secondary disabled:opacity-50"
        >
          {loading ? 'Uploading…' : 'Upload'}
        </button>
      </form>

      {error && <p className="text-red-600">{error}</p>}

      {result && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="font-medium text-slate-700">Upload result</p>
          <p className="text-sm text-slate-600">File: {String(result.filename)}</p>
          {result.deduction_mapping && Object.keys(result.deduction_mapping as object).length > 0 && (
            <p className="mt-2 text-sm text-brand-primary">
              Mapped to: {Object.keys(result.deduction_mapping as object).join(', ')}
            </p>
          )}
          {result.chunks_ingested != null && (
            <p className="text-sm text-slate-500">Chunks ingested: {Number(result.chunks_ingested)}</p>
          )}
        </div>
      )}
    </div>
  );
}
