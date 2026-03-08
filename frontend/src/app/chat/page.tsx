'use client';

import { useState } from 'react';
import { askChatPost } from '@/services/api';

export default function ChatPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await askChatPost(question.trim());
      setAnswer(res.answer);
      setSources(res.sources || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-dark">Tax Chat</h1>
      <p className="text-slate-600">Ask tax questions; answers include source citations.</p>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What is the 80C deduction limit?"
          className="flex-1 rounded-lg border border-slate-300 px-4 py-2 focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-primary px-4 py-2 text-white hover:bg-brand-secondary disabled:opacity-50"
        >
          {loading ? 'Asking…' : 'Ask'}
        </button>
      </form>

      {error && <p className="text-red-600">{error}</p>}

      {answer && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="whitespace-pre-wrap text-slate-800">{answer}</p>
          {sources.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <span className="text-sm font-medium text-slate-500">Sources: </span>
              <span className="text-sm text-brand-primary">{sources.join(' • ')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
