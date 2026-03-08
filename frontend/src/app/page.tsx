export default function Home() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-brand-dark">D_Duct — AI Tax Copilot</h1>
      <p className="text-slate-600 max-w-xl">
        Get conversational tax guidance, discover deductions, run tax planning simulations,
        and track compliance — all powered by your local RAG and Ollama.
      </p>
      <div className="flex gap-4">
        <a
          href="/chat"
          className="rounded-lg bg-brand-primary px-4 py-2 text-white hover:bg-brand-secondary"
        >
          Open Chat
        </a>
        <a
          href="/dashboard"
          className="rounded-lg border border-brand-primary px-4 py-2 text-brand-primary hover:bg-brand-primary/10"
        >
          Dashboard
        </a>
      </div>
    </div>
  );
}
