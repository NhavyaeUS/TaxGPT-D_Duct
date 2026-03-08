import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'D_Duct — AI Tax Copilot',
  description: 'AI-powered tax assistant',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <nav className="border-b border-slate-200 bg-white/80 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
            <a href="/" className="font-semibold text-brand-primary">D_Duct</a>
            <a href="/chat" className="text-slate-600 hover:text-brand-primary">Chat</a>
            <a href="/dashboard" className="text-slate-600 hover:text-brand-primary">Dashboard</a>
            <a href="/profile" className="text-slate-600 hover:text-brand-primary">Profile</a>
            <a href="/documents" className="text-slate-600 hover:text-brand-primary">Documents</a>
            <a href="/compliance" className="text-slate-600 hover:text-brand-primary">Compliance</a>
          </div>
        </nav>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
