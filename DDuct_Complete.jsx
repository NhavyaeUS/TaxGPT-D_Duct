import { useState, useRef, useEffect, useCallback } from "react";

// ─── RECHARTS (dynamic import simulation via CDN awareness) ───
// We'll use inline SVG charts to avoid CDN dependency issues

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS & MOCK DATA
// ═══════════════════════════════════════════════════════════════

const COLORS = {
  bg: "#07090F",
  surface: "rgba(255,255,255,0.03)",
  surfaceHover: "rgba(255,255,255,0.05)",
  border: "rgba(255,255,255,0.07)",
  borderAccent: "rgba(59,130,246,0.3)",
  blue: "#3b82f6",
  purple: "#8b5cf6",
  green: "#4ade80",
  amber: "#fbbf24",
  red: "#f87171",
  textPrimary: "#f1f5f9",
  textSecondary: "rgba(255,255,255,0.55)",
  textMuted: "rgba(255,255,255,0.25)",
};

const NAV = [
  { id: "dashboard", icon: "▦", label: "Dashboard" },
  { id: "chat",      icon: "✦", label: "Chat" },
  { id: "profile",   icon: "◉", label: "Profile" },
  { id: "deductions",icon: "⊛", label: "Deductions" },
  { id: "compliance",icon: "◈", label: "Compliance" },
  { id: "documents", icon: "⊟", label: "Documents" },
  { id: "settings",  icon: "◎", label: "Settings" },
];

const MOCK_MESSAGES = [
  { id: 1, role: "ai",   text: "Welcome to D_Duct. I've analyzed your 2024 tax profile — you have 3 unclaimed deductions worth ~₹4.2L. Want a breakdown?", time: "09:41", confidence: 0.96 },
  { id: 2, role: "user", text: "Yes, show me what I'm missing.", time: "09:42" },
  { id: 3, role: "ai",   text: "Based on your profile: Home Office (₹1.84L), Professional Development (₹62K), and Health Insurance premiums (₹1.74L). Together that's ₹4.2L in potential deductions. Shall I generate a detailed report?", time: "09:42", confidence: 0.91, sources: ["ITR Guidelines 2024", "Section 80D Rules"] },
];

const INCOME_DATA = [
  { month: "Apr", income: 72000, tax: 18000 },
  { month: "May", income: 68000, tax: 17000 },
  { month: "Jun", income: 85000, tax: 22000 },
  { month: "Jul", income: 91000, tax: 24000 },
  { month: "Aug", income: 78000, tax: 20000 },
  { month: "Sep", income: 95000, tax: 25000 },
  { month: "Oct", income: 88000, tax: 23000 },
  { month: "Nov", income: 102000, tax: 27000 },
  { month: "Dec", income: 97000, tax: 26000 },
];

const DEDUCTION_DATA = [
  { name: "80C", amount: 150000, claimed: 95000, color: "#3b82f6" },
  { name: "80D", amount: 50000,  claimed: 25000, color: "#8b5cf6" },
  { name: "HRA", amount: 84000,  claimed: 84000, color: "#4ade80" },
  { name: "80E", amount: 30000,  claimed: 0,     color: "#fbbf24" },
];

const DEADLINES = [
  { label: "Advance Tax Q4",      date: "Mar 15, 2025", daysLeft: 8,  urgent: true  },
  { label: "ITR Filing Deadline", date: "Jul 31, 2025", daysLeft: 145, urgent: false },
  { label: "Form 16 from Employer",date: "Jun 15, 2025",daysLeft: 100, urgent: false },
  { label: "Audit Report",        date: "Sep 30, 2025", daysLeft: 207, urgent: false },
];

const DEDUCTION_CARDS = [
  {
    code: "80C", title: "Section 80C",
    desc: "Investments in ELSS, PPF, NSC, Life Insurance, EPF, and tuition fees.",
    eligible: true, max: "₹1,50,000", saved: "₹46,800",
    items: ["ELSS Mutual Funds", "PPF Contributions", "Life Insurance Premium", "NSC", "5yr Bank FD"],
    status: "Partial", claimed: 95000, total: 150000,
  },
  {
    code: "80D", title: "Section 80D",
    desc: "Health insurance premiums for self, family, and parents.",
    eligible: true, max: "₹75,000", saved: "₹23,400",
    items: ["Self & Family: ₹25,000", "Senior Citizen Parents: ₹50,000"],
    status: "Unclaimed", claimed: 25000, total: 75000,
  },
  {
    code: "HRA", title: "House Rent Allowance",
    desc: "Exemption on rent paid if HRA is part of your salary structure.",
    eligible: true, max: "₹84,000", saved: "₹26,208",
    items: ["40-50% of basic salary", "Actual rent paid", "10% of salary deduction"],
    status: "Claimed", claimed: 84000, total: 84000,
  },
  {
    code: "80E", title: "Education Loan (80E)",
    desc: "Interest deduction on education loans for higher studies.",
    eligible: false, max: "No limit", saved: "₹9,360",
    items: ["Interest on education loan", "For self, spouse, or children", "8 years deduction period"],
    status: "Unclaimed", claimed: 0, total: 30000,
  },
  {
    code: "80G", title: "Donations (80G)",
    desc: "Deductions for donations to approved charitable institutions.",
    eligible: true, max: "10% of Income", saved: "₹3,120",
    items: ["50-100% deduction based on fund", "Must be to approved entities", "Cash limit: ₹2,000"],
    status: "Unclaimed", claimed: 0, total: 10000,
  },
  {
    code: "NPS", title: "NPS (80CCD)",
    desc: "Additional ₹50,000 deduction for NPS contributions over 80C limit.",
    eligible: true, max: "₹50,000", saved: "₹15,600",
    items: ["Over and above 80C limit", "Employer contribution separate", "Tax-deferred growth"],
    status: "Unclaimed", claimed: 0, total: 50000,
  },
];

const DOCUMENTS = [
  { name: "Form 16 - FY2024.pdf",    size: "284 KB", type: "pdf",  tag: "Income",     uploaded: "Jan 28, 2025", status: "Verified" },
  { name: "1099-NEC Freelance.pdf",  size: "156 KB", type: "pdf",  tag: "Income",     uploaded: "Feb 03, 2025", status: "Verified" },
  { name: "Receipts Q4 2024.zip",    size: "2.1 MB", type: "zip",  tag: "Receipts",   uploaded: "Mar 01, 2025", status: "Processing" },
  { name: "80C Investments.pdf",     size: "432 KB", type: "pdf",  tag: "Investment", uploaded: "Feb 14, 2025", status: "Verified" },
  { name: "Health Insurance.pdf",    size: "198 KB", type: "pdf",  tag: "Insurance",  uploaded: "Mar 05, 2025", status: "Verified" },
  { name: "Rent Receipts 2024.pdf",  size: "876 KB", type: "pdf",  tag: "HRA",        uploaded: "Feb 20, 2025", status: "Verified" },
];

// ═══════════════════════════════════════════════════════════════
// UTILITY COMPONENTS
// ═══════════════════════════════════════════════════════════════

const Badge = ({ label, color = "blue" }) => {
  const map = {
    blue:    { bg: "rgba(59,130,246,0.12)",  text: "#60a5fa",  dot: "#3b82f6" },
    green:   { bg: "rgba(74,222,128,0.12)",  text: "#4ade80",  dot: "#4ade80" },
    amber:   { bg: "rgba(251,191,36,0.12)",  text: "#fbbf24",  dot: "#fbbf24" },
    red:     { bg: "rgba(248,113,113,0.12)", text: "#f87171",  dot: "#f87171" },
    purple:  { bg: "rgba(139,92,246,0.12)",  text: "#a78bfa",  dot: "#8b5cf6" },
  };
  const c = map[color] || map.blue;
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: 10, fontFamily: "'DM Mono',monospace",
      letterSpacing: "0.07em", padding: "2px 8px", borderRadius: 4,
      display: "inline-flex", alignItems: "center", gap: 5 }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: c.dot }} />
      {label}
    </span>
  );
};

const statusColor = (s) => ({ Verified: "green", Processing: "amber", Unclaimed: "blue", Claimed: "green", Partial: "amber" }[s] || "blue");

const Card = ({ children, style = {}, hover = true }) => (
  <div style={{
    background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 12,
    padding: "18px 20px", position: "relative", overflow: "hidden",
    transition: "border-color 0.2s, background 0.2s", ...style,
  }}
    onMouseEnter={e => { if (hover) { e.currentTarget.style.borderColor = "rgba(59,130,246,0.25)"; e.currentTarget.style.background = COLORS.surfaceHover; }}}
    onMouseLeave={e => { if (hover) { e.currentTarget.style.borderColor = COLORS.border; e.currentTarget.style.background = COLORS.surface; }}}
  >
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1,
      background: "linear-gradient(90deg, transparent, rgba(59,130,246,0.25), transparent)" }} />
    {children}
  </div>
);

const SectionTitle = ({ children, action }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
    <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 11, fontWeight: 600,
      color: COLORS.textMuted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
      {children}
    </span>
    {action && <span style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", color: COLORS.blue, cursor: "pointer", opacity: 0.8 }}>{action}</span>}
  </div>
);

// Mini inline bar chart
const BarChart = ({ data }) => {
  const max = Math.max(...data.map(d => d.income));
  const W = 520, H = 120, pad = 30;
  const bw = (W - pad * 2) / data.length - 4;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H + 30}`} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="taxGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      {data.map((d, i) => {
        const x = pad + i * ((W - pad * 2) / data.length);
        const ih = (d.income / max) * H;
        const th = (d.tax / max) * H;
        return (
          <g key={i}>
            <rect x={x} y={H - ih} width={bw * 0.55} height={ih} rx={3} fill="url(#incGrad)" opacity={0.85} />
            <rect x={x + bw * 0.58} y={H - th} width={bw * 0.55} height={th} rx={3} fill="url(#taxGrad)" opacity={0.85} />
            <text x={x + bw * 0.55} y={H + 16} textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize={9} fontFamily="DM Mono,monospace">{d.month}</text>
          </g>
        );
      })}
      {/* Legend */}
      <circle cx={pad} cy={H + 28} r={4} fill="#3b82f6" />
      <text x={pad + 8} y={H + 32} fill="rgba(255,255,255,0.4)" fontSize={9} fontFamily="DM Mono,monospace">Income</text>
      <circle cx={pad + 70} cy={H + 28} r={4} fill="#8b5cf6" />
      <text x={pad + 78} y={H + 32} fill="rgba(255,255,255,0.4)" fontSize={9} fontFamily="DM Mono,monospace">Tax</text>
    </svg>
  );
};

// Donut chart
const DonutChart = ({ segments, size = 100 }) => {
  const r = 38, cx = 50, cy = 50, circ = 2 * Math.PI * r;
  const total = segments.reduce((a, s) => a + s.value, 0);
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={12} />
      {segments.map((s, i) => {
        const dash = (s.value / total) * circ;
        const el = (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color}
            strokeWidth={12} strokeDasharray={`${dash} ${circ - dash}`}
            strokeDashoffset={-offset} strokeLinecap="round"
            style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
        );
        offset += dash;
        return el;
      })}
    </svg>
  );
};

// Progress bar
const ProgressBar = ({ value, max, color = "#3b82f6" }) => (
  <div style={{ height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden" }}>
    <div style={{ height: "100%", width: `${Math.min(100, (value / max) * 100)}%`,
      background: `linear-gradient(90deg, ${color}, ${color}aa)`, borderRadius: 2,
      transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)" }} />
  </div>
);

// ═══════════════════════════════════════════════════════════════
// PAGE: DASHBOARD
// ═══════════════════════════════════════════════════════════════

const DashboardPage = ({ navigate }) => (
  <div style={{ animation: "fadeIn 0.3s ease" }}>
    {/* Header */}
    <div style={{ marginBottom: 28 }}>
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>
        Overview
      </div>
      <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4, letterSpacing: "0.05em" }}>
        FISCAL YEAR 2024–25 · LAST SYNCED 2H AGO
      </div>
    </div>

    {/* KPI row */}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
      {[
        { label: "GROSS INCOME", value: "₹10.2L", delta: "+12% YoY", up: true },
        { label: "TOTAL TAX",    value: "₹1.88L", delta: "Effective 18.4%", up: false },
        { label: "DEDUCTIONS",   value: "₹4.20L", delta: "3 unclaimed", up: true },
        { label: "EST. REFUND",  value: "₹62,400", delta: "+₹8,200 optimized", up: true },
      ].map(k => (
        <Card key={k.label} style={{ padding: "16px 18px" }}>
          <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, letterSpacing: "0.07em", marginBottom: 8 }}>{k.label}</div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 700, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>{k.value}</div>
          <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: k.up ? COLORS.green : COLORS.amber, marginTop: 4 }}>
            {k.up ? "↑" : "—"} {k.delta}
          </div>
        </Card>
      ))}
    </div>

    {/* Charts row */}
    <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14, marginBottom: 20 }}>
      <Card>
        <SectionTitle>Income vs Tax (Monthly)</SectionTitle>
        <BarChart data={INCOME_DATA} />
      </Card>
      <Card>
        <SectionTitle>Deduction Breakdown</SectionTitle>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <DonutChart size={110} segments={DEDUCTION_DATA.map(d => ({ value: d.claimed || 1000, color: d.color }))} />
          <div style={{ flex: 1 }}>
            {DEDUCTION_DATA.map(d => (
              <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: 11, color: COLORS.textSecondary, fontFamily: "'DM Mono',monospace" }}>{d.name}</span>
                <span style={{ fontSize: 11, color: COLORS.textPrimary, fontFamily: "'DM Mono',monospace" }}>
                  ₹{(d.claimed / 1000).toFixed(0)}K
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>

    {/* Bottom row */}
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      {/* Deadlines */}
      <Card>
        <SectionTitle action={<span onClick={() => navigate("compliance")} style={{ cursor: "pointer" }}>View all →</span>}>
          Upcoming Deadlines
        </SectionTitle>
        {DEADLINES.map(d => (
          <div key={d.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "9px 0", borderBottom: `1px solid ${COLORS.border}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {d.urgent && <div style={{ width: 6, height: 6, borderRadius: "50%", background: COLORS.red,
                boxShadow: "0 0 6px rgba(248,113,113,0.6)", animation: "pulse 2s infinite", flexShrink: 0 }} />}
              <span style={{ fontSize: 12.5, color: COLORS.textSecondary }}>{d.label}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: d.urgent ? COLORS.red : COLORS.textMuted }}>{d.date}</span>
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 9, color: COLORS.textMuted }}>{d.daysLeft}d left</span>
            </div>
          </div>
        ))}
      </Card>

      {/* Compliance alerts */}
      <Card>
        <SectionTitle action={<span onClick={() => navigate("deductions")} style={{ cursor: "pointer" }}>View all →</span>}>
          Deduction Opportunities
        </SectionTitle>
        {DEDUCTION_CARDS.slice(0, 4).map(d => (
          <div key={d.code} style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 12, color: COLORS.textSecondary }}>{d.title}</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <Badge label={d.status} color={statusColor(d.status)} />
                <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textPrimary }}>{d.saved}</span>
              </div>
            </div>
            <ProgressBar value={d.claimed} max={d.total} color={d.code === "HRA" ? COLORS.green : COLORS.blue} />
          </div>
        ))}
      </Card>
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════
// PAGE: CHAT (full page)
// ═══════════════════════════════════════════════════════════════

const ChatPage = () => {
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMessages(m => [...m, { id: Date.now(), role: "user", text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages(m => [...m, {
        id: Date.now() + 1, role: "ai", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: "Based on your tax profile and uploaded documents, I can identify several optimization strategies. Your current effective tax rate of 18.4% could potentially be reduced to 15.2% through strategic deduction planning. Would you like me to generate a personalized tax optimization report?",
        confidence: 0.89, sources: ["ITR Circular 2024", "CBDT Notification 87/2024"],
      }]);
    }, 1800);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 80px)", animation: "fadeIn 0.3s ease" }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>AI Tax Chat</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4, letterSpacing: "0.05em" }}>POWERED BY D_DUCT RAG ENGINE</div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, paddingRight: 8 }}>
        {messages.map(msg => (
          <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start", gap: 6 }}>
            {msg.role === "ai" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 24, height: 24, borderRadius: 6, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>✦</div>
                <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted }}>D_Duct AI</span>
                {msg.confidence && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.15)", borderRadius: 4, padding: "1px 7px" }}>
                    <div style={{ width: 4, height: 4, borderRadius: "50%", background: COLORS.green }} />
                    <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 9, color: COLORS.green }}>{Math.round(msg.confidence * 100)}% confident</span>
                  </div>
                )}
              </div>
            )}
            <div style={{
              maxWidth: "75%", padding: "11px 14px", borderRadius: 12,
              borderBottomRightRadius: msg.role === "user" ? 4 : 12,
              borderBottomLeftRadius: msg.role === "ai" ? 4 : 12,
              background: msg.role === "user"
                ? "linear-gradient(135deg,rgba(59,130,246,0.28),rgba(139,92,246,0.18))"
                : COLORS.surface,
              border: `1px solid ${msg.role === "user" ? "rgba(59,130,246,0.25)" : COLORS.border}`,
              fontSize: 13, lineHeight: 1.65, color: "rgba(255,255,255,0.85)",
              fontFamily: "'DM Sans',sans-serif", fontWeight: 300,
            }}>
              {msg.text}
            </div>
            {msg.sources && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {msg.sources.map(s => (
                  <span key={s} style={{ fontFamily: "'DM Mono',monospace", fontSize: 9, color: COLORS.blue,
                    background: "rgba(59,130,246,0.07)", border: "1px solid rgba(59,130,246,0.15)",
                    padding: "2px 7px", borderRadius: 4 }}>
                    ⊕ {s}
                  </span>
                ))}
              </div>
            )}
            <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 9, color: COLORS.textMuted }}>{msg.time}</span>
          </div>
        ))}
        {typing && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 24, height: 24, borderRadius: 6, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>✦</div>
            <div style={{ display: "flex", gap: 4, padding: "10px 14px", background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: "12px 12px 12px 4px" }}>
              {[0, 200, 400].map(d => (
                <div key={d} style={{ width: 5, height: 5, borderRadius: "50%", background: "rgba(255,255,255,0.3)", animation: `typingBounce 1.2s ${d}ms infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div style={{ marginTop: 16, background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "12px 14px" }}>
        <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }}}
          placeholder="Ask about deductions, deadlines, tax strategies…"
          style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: "rgba(255,255,255,0.85)",
            fontSize: 13, fontFamily: "'DM Sans',sans-serif", fontWeight: 300, resize: "none", lineHeight: 1.5, minHeight: 44 }} rows={2} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted }}>⇪ Attach document</span>
          <button onClick={send} style={{ padding: "7px 18px", background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", border: "none",
            borderRadius: 8, color: "white", fontSize: 12, fontFamily: "'DM Mono',monospace", cursor: "pointer", letterSpacing: "0.04em" }}>
            SEND ↵
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PAGE: PROFILE
// ═══════════════════════════════════════════════════════════════

const ProfilePage = () => {
  const [form, setForm] = useState({
    name: "Aditya Kumar", email: "aditya@email.com", pan: "ABCDE1234F",
    income: "1020000", employment: "salaried", regime: "new",
    investments: "150000", insurance: "25000", rent: "84000",
    loan: "0", dependents: "1",
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const Field = ({ label, children }) => (
    <div style={{ marginBottom: 18 }}>
      <label style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, letterSpacing: "0.07em", display: "block", marginBottom: 7, textTransform: "uppercase" }}>{label}</label>
      {children}
    </div>
  );

  const inputStyle = {
    width: "100%", background: "rgba(255,255,255,0.04)", border: `1px solid ${COLORS.border}`,
    borderRadius: 8, padding: "9px 13px", color: COLORS.textPrimary, fontSize: 13,
    fontFamily: "'DM Sans',sans-serif", outline: "none",
    transition: "border-color 0.2s",
  };

  const selectStyle = { ...inputStyle, cursor: "pointer" };

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>Tax Profile</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>Your financial profile for accurate deduction analysis</div>
      </div>

      {/* Avatar + identity */}
      <Card style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 56, height: 56, borderRadius: 14, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700, fontFamily: "'Syne',sans-serif", flexShrink: 0 }}>AK</div>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700, color: COLORS.textPrimary }}>{form.name}</div>
          <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 3 }}>PAN: {form.pan} · FY 2024–25</div>
        </div>
        <div style={{ marginLeft: "auto" }}><Badge label="Profile 82% complete" color="amber" /></div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {/* Personal */}
        <Card>
          <SectionTitle>Personal Information</SectionTitle>
          <Field label="Full Name">
            <input style={inputStyle} value={form.name} onChange={e => set("name", e.target.value)} />
          </Field>
          <Field label="Email Address">
            <input style={inputStyle} value={form.email} onChange={e => set("email", e.target.value)} />
          </Field>
          <Field label="PAN Number">
            <input style={inputStyle} value={form.pan} onChange={e => set("pan", e.target.value)} />
          </Field>
          <Field label="Dependents">
            <input style={inputStyle} type="number" value={form.dependents} onChange={e => set("dependents", e.target.value)} />
          </Field>
        </Card>

        {/* Financial */}
        <Card>
          <SectionTitle>Financial Details</SectionTitle>
          <Field label="Annual Gross Income (₹)">
            <input style={inputStyle} type="number" value={form.income} onChange={e => set("income", e.target.value)} />
          </Field>
          <Field label="Employment Type">
            <select style={selectStyle} value={form.employment} onChange={e => set("employment", e.target.value)}>
              <option value="salaried">Salaried</option>
              <option value="freelance">Freelance / Self-employed</option>
              <option value="business">Business Owner</option>
            </select>
          </Field>
          <Field label="Tax Regime">
            <select style={selectStyle} value={form.regime} onChange={e => set("regime", e.target.value)}>
              <option value="new">New Regime (FY2024)</option>
              <option value="old">Old Regime</option>
            </select>
          </Field>
        </Card>

        {/* Investments */}
        <Card>
          <SectionTitle>Investments & Insurance</SectionTitle>
          <Field label="80C Investments (₹)">
            <input style={inputStyle} type="number" value={form.investments} onChange={e => set("investments", e.target.value)} />
          </Field>
          <Field label="Health Insurance Premium (₹)">
            <input style={inputStyle} type="number" value={form.insurance} onChange={e => set("insurance", e.target.value)} />
          </Field>
          <Field label="Education Loan Interest (₹)">
            <input style={inputStyle} type="number" value={form.loan} onChange={e => set("loan", e.target.value)} />
          </Field>
        </Card>

        {/* Housing */}
        <Card>
          <SectionTitle>Housing</SectionTitle>
          <Field label="Annual Rent Paid (₹)">
            <input style={inputStyle} type="number" value={form.rent} onChange={e => set("rent", e.target.value)} />
          </Field>
          <Field label="HRA Received (₹)">
            <input style={inputStyle} type="number" defaultValue="84000" />
          </Field>
          <Field label="City">
            <select style={selectStyle}>
              <option>Metro (Mumbai / Delhi / Bangalore)</option>
              <option>Non-Metro</option>
            </select>
          </Field>
        </Card>
      </div>

      <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
        <button style={{ padding: "10px 24px", background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", border: "none",
          borderRadius: 9, color: "white", fontSize: 12, fontFamily: "'DM Mono',monospace", cursor: "pointer", letterSpacing: "0.05em" }}>
          SAVE PROFILE
        </button>
        <button style={{ padding: "10px 24px", background: "transparent", border: `1px solid ${COLORS.border}`,
          borderRadius: 9, color: COLORS.textSecondary, fontSize: 12, fontFamily: "'DM Mono',monospace", cursor: "pointer" }}>
          RECALCULATE
        </button>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PAGE: DEDUCTIONS
// ═══════════════════════════════════════════════════════════════

const DeductionsPage = () => {
  const [expanded, setExpanded] = useState(null);
  const totalSavings = DEDUCTION_CARDS.reduce((a, d) => a + parseInt(d.saved.replace(/[₹,]/g, "")), 0);

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>Deductions</div>
          <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>TAX SAVINGS OPPORTUNITIES IDENTIFIED</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, marginBottom: 4 }}>TOTAL SAVINGS POTENTIAL</div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800, color: COLORS.green, letterSpacing: "-0.03em" }}>
            ₹{totalSavings.toLocaleString()}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {DEDUCTION_CARDS.map(d => (
          <div key={d.code} onClick={() => setExpanded(expanded === d.code ? null : d.code)}
            style={{ background: COLORS.surface, border: `1px solid ${expanded === d.code ? COLORS.borderAccent : COLORS.border}`,
              borderRadius: 12, padding: "18px 20px", cursor: "pointer", transition: "all 0.2s",
              opacity: d.eligible ? 1 : 0.6 }}
            onMouseEnter={e => { if (expanded !== d.code) e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; }}
            onMouseLeave={e => { if (expanded !== d.code) e.currentTarget.style.borderColor = COLORS.border; }}
          >
            {/* Top line */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1,
              background: "linear-gradient(90deg,transparent,rgba(59,130,246,0.2),transparent)", borderRadius: "12px 12px 0 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div>
                <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, letterSpacing: "0.1em", marginBottom: 4 }}>{d.code}</div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 14, fontWeight: 700, color: COLORS.textPrimary }}>{d.title}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5 }}>
                <Badge label={d.status} color={statusColor(d.status)} />
                {!d.eligible && <Badge label="Ineligible" color="red" />}
              </div>
            </div>

            <p style={{ fontSize: 12, color: COLORS.textSecondary, lineHeight: 1.6, marginBottom: 12, fontFamily: "'DM Sans',sans-serif" }}>{d.desc}</p>

            <ProgressBar value={d.claimed} max={d.total} color={d.status === "Claimed" ? COLORS.green : COLORS.blue} />

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted }}>
                ₹{(d.claimed / 1000).toFixed(0)}K / {d.max}
              </span>
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.green }}>Save {d.saved}</span>
            </div>

            {/* Expanded details */}
            {expanded === d.code && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${COLORS.border}` }}>
                <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, marginBottom: 8, letterSpacing: "0.06em" }}>ELIGIBLE ITEMS</div>
                {d.items.map(item => (
                  <div key={item} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 4, height: 4, borderRadius: "50%", background: COLORS.blue, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: COLORS.textSecondary, fontFamily: "'DM Sans',sans-serif" }}>{item}</span>
                  </div>
                ))}
                {d.eligible && d.status !== "Claimed" && (
                  <button style={{ marginTop: 10, padding: "7px 14px", background: "rgba(59,130,246,0.15)",
                    border: "1px solid rgba(59,130,246,0.25)", borderRadius: 7, color: "#60a5fa",
                    fontSize: 11, fontFamily: "'DM Mono',monospace", cursor: "pointer", letterSpacing: "0.04em" }}>
                    CLAIM DEDUCTION →
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PAGE: COMPLIANCE
// ═══════════════════════════════════════════════════════════════

const CompliancePage = () => {
  const checklist = [
    { item: "Form 16 collected from employer", done: true },
    { item: "Bank statements downloaded", done: true },
    { item: "Investment proofs submitted", done: true },
    { item: "80C documents compiled", done: false },
    { item: "80D premium receipts collected", done: false },
    { item: "HRA rent receipts verified", done: true },
    { item: "Capital gains statement obtained", done: false },
    { item: "Foreign income declared (if any)", done: true },
  ];
  const done = checklist.filter(c => c.done).length;

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>Compliance</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>TAX FILING READINESS & DEADLINES</div>
      </div>

      {/* Status overview */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { label: "FILING READINESS", value: `${Math.round((done / checklist.length) * 100)}%`, color: COLORS.green },
          { label: "DOCS VERIFIED", value: `${done}/${checklist.length}`, color: COLORS.blue },
          { label: "URGENT ITEMS", value: "2", color: COLORS.red },
        ].map(s => (
          <Card key={s.label} style={{ textAlign: "center", padding: "20px 16px" }}>
            <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, letterSpacing: "0.07em", marginBottom: 10 }}>{s.label}</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {/* Checklist */}
        <Card>
          <SectionTitle>Document Checklist</SectionTitle>
          <div style={{ marginBottom: 10 }}>
            <ProgressBar value={done} max={checklist.length} color={COLORS.green} />
            <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted, marginTop: 6 }}>{done} of {checklist.length} complete</div>
          </div>
          {checklist.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <div style={{
                width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                background: c.done ? "rgba(74,222,128,0.15)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${c.done ? "rgba(74,222,128,0.3)" : COLORS.border}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 9, color: COLORS.green,
              }}>
                {c.done ? "✓" : ""}
              </div>
              <span style={{ fontSize: 12.5, color: c.done ? COLORS.textSecondary : COLORS.textPrimary }}>{c.item}</span>
            </div>
          ))}
        </Card>

        {/* Deadlines detail */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Card>
            <SectionTitle>Tax Deadlines 2025</SectionTitle>
            {DEADLINES.map(d => (
              <div key={d.label} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "10px 0", borderBottom: `1px solid ${COLORS.border}` }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 8, flexShrink: 0,
                  background: d.urgent ? "rgba(248,113,113,0.1)" : "rgba(59,130,246,0.08)",
                  border: `1px solid ${d.urgent ? "rgba(248,113,113,0.2)" : "rgba(59,130,246,0.15)"}`,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                }}>
                  <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 14, fontWeight: 500, color: d.urgent ? COLORS.red : COLORS.blue, lineHeight: 1 }}>
                    {d.date.split(",")[0].split(" ")[1]}
                  </div>
                  <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 8, color: COLORS.textMuted }}>
                    {d.date.split(" ")[0].toUpperCase()}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, color: COLORS.textPrimary, marginBottom: 3 }}>{d.label}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted }}>{d.daysLeft} days remaining</span>
                    {d.urgent && <Badge label="Urgent" color="red" />}
                  </div>
                </div>
              </div>
            ))}
          </Card>

          {/* Compliance status */}
          <Card>
            <SectionTitle>Compliance Status</SectionTitle>
            {[
              { label: "Advance Tax", status: "On Track", color: "green" },
              { label: "TDS Reconciliation", status: "Review Needed", color: "amber" },
              { label: "GST Filing", status: "Not Applicable", color: "purple" },
              { label: "ITR Filing", status: "Pending", color: "blue" },
            ].map(s => (
              <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: `1px solid ${COLORS.border}` }}>
                <span style={{ fontSize: 12.5, color: COLORS.textSecondary }}>{s.label}</span>
                <Badge label={s.status} color={s.color} />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PAGE: DOCUMENTS
// ═══════════════════════════════════════════════════════════════

const DocumentsPage = () => {
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState("All");
  const tags = ["All", "Income", "Investment", "Insurance", "HRA", "Receipts"];
  const filtered = filter === "All" ? DOCUMENTS : DOCUMENTS.filter(d => d.tag === filter);

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>Documents</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>UPLOAD · MANAGE · TAG</div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); }}
        style={{
          border: `2px dashed ${dragging ? COLORS.blue : COLORS.border}`,
          borderRadius: 12, padding: "36px 24px", textAlign: "center",
          marginBottom: 20, background: dragging ? "rgba(59,130,246,0.05)" : "transparent",
          transition: "all 0.2s", cursor: "pointer",
        }}>
        <div style={{ fontSize: 24, marginBottom: 10 }}>⇪</div>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 14, fontWeight: 600, color: COLORS.textPrimary, marginBottom: 5 }}>
          Drop files here or click to upload
        </div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted }}>PDF, ZIP, JPG · Max 10MB per file</div>
      </div>

      {/* Tag filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {tags.map(t => (
          <button key={t} onClick={() => setFilter(t)}
            style={{
              padding: "5px 14px", borderRadius: 20, cursor: "pointer", fontSize: 11,
              fontFamily: "'DM Mono',monospace", letterSpacing: "0.04em", transition: "all 0.15s",
              background: filter === t ? "rgba(59,130,246,0.15)" : COLORS.surface,
              border: `1px solid ${filter === t ? "rgba(59,130,246,0.35)" : COLORS.border}`,
              color: filter === t ? COLORS.blue : COLORS.textSecondary,
            }}>
            {t}
          </button>
        ))}
      </div>

      {/* File list */}
      <Card hover={false}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", gap: 0 }}>
          {/* Header */}
          {["Document", "Tag", "Size", "Uploaded", "Status"].map(h => (
            <div key={h} style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: COLORS.textMuted,
              letterSpacing: "0.07em", padding: "4px 0 12px", borderBottom: `1px solid ${COLORS.border}`, textTransform: "uppercase" }}>
              {h}
            </div>
          ))}
          {/* Rows */}
          {filtered.map(doc => (
            <>
              <div key={doc.name + "n"} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0",
                borderBottom: `1px solid ${COLORS.border}` }}>
                <div style={{ width: 32, height: 32, borderRadius: 7, background: "rgba(59,130,246,0.1)",
                  border: "1px solid rgba(59,130,246,0.15)", display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: 11, flexShrink: 0 }}>
                  {doc.type === "pdf" ? "📄" : "📦"}
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: COLORS.textPrimary }}>{doc.name}</div>
                </div>
              </div>
              <div key={doc.name + "t"} style={{ padding: "12px 0", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center" }}>
                <Badge label={doc.tag} color="purple" />
              </div>
              <div key={doc.name + "s"} style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted,
                padding: "12px 0", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center" }}>{doc.size}</div>
              <div key={doc.name + "u"} style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted,
                padding: "12px 0", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center" }}>{doc.uploaded}</div>
              <div key={doc.name + "v"} style={{ padding: "12px 0", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center" }}>
                <Badge label={doc.status} color={statusColor(doc.status)} />
              </div>
            </>
          ))}
        </div>
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PAGE: SETTINGS
// ═══════════════════════════════════════════════════════════════

const SettingsPage = () => {
  const [darkMode, setDarkMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState(true);

  const Toggle = ({ value, onChange }) => (
    <div onClick={() => onChange(!value)} style={{
      width: 40, height: 22, borderRadius: 11, cursor: "pointer", transition: "background 0.2s",
      background: value ? "linear-gradient(135deg,#3b82f6,#8b5cf6)" : "rgba(255,255,255,0.1)",
      position: "relative",
    }}>
      <div style={{
        position: "absolute", top: 3, left: value ? 20 : 3, width: 16, height: 16,
        borderRadius: "50%", background: "white", transition: "left 0.2s",
        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
      }} />
    </div>
  );

  const SettingRow = ({ label, desc, children }) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "14px 0", borderBottom: `1px solid ${COLORS.border}` }}>
      <div>
        <div style={{ fontSize: 13, color: COLORS.textPrimary, marginBottom: 2 }}>{label}</div>
        {desc && <div style={{ fontSize: 11, color: COLORS.textMuted, fontFamily: "'DM Mono',monospace" }}>{desc}</div>}
      </div>
      {children}
    </div>
  );

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>Settings</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>PREFERENCES & ACCOUNT</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div>
          <Card style={{ marginBottom: 14 }}>
            <SectionTitle>Appearance</SectionTitle>
            <SettingRow label="Dark Mode" desc="Toggle between dark and light theme">
              <Toggle value={darkMode} onChange={setDarkMode} />
            </SettingRow>
            <SettingRow label="Compact View" desc="Reduce spacing in workspace">
              <Toggle value={false} onChange={() => {}} />
            </SettingRow>
          </Card>

          <Card>
            <SectionTitle>Notifications</SectionTitle>
            <SettingRow label="Deadline Alerts" desc="Get reminders before tax deadlines">
              <Toggle value={notifications} onChange={setNotifications} />
            </SettingRow>
            <SettingRow label="AI Suggestions" desc="Proactive tax optimization tips">
              <Toggle value={aiSuggestions} onChange={setAiSuggestions} />
            </SettingRow>
            <SettingRow label="Document Reminders" desc="Alerts for missing documents">
              <Toggle value={true} onChange={() => {}} />
            </SettingRow>
          </Card>
        </div>

        <div>
          <Card style={{ marginBottom: 14 }}>
            <SectionTitle>Account</SectionTitle>
            <SettingRow label="Email" desc="aditya@email.com">
              <button style={{ padding: "5px 12px", background: COLORS.surface, border: `1px solid ${COLORS.border}`,
                borderRadius: 6, color: COLORS.textSecondary, fontSize: 11, fontFamily: "'DM Mono',monospace", cursor: "pointer" }}>
                CHANGE
              </button>
            </SettingRow>
            <SettingRow label="Password">
              <button style={{ padding: "5px 12px", background: COLORS.surface, border: `1px solid ${COLORS.border}`,
                borderRadius: 6, color: COLORS.textSecondary, fontSize: 11, fontFamily: "'DM Mono',monospace", cursor: "pointer" }}>
                UPDATE
              </button>
            </SettingRow>
            <SettingRow label="Two-Factor Auth" desc="Adds extra layer of security">
              <Toggle value={false} onChange={() => {}} />
            </SettingRow>
          </Card>

          <Card>
            <SectionTitle>Data & Privacy</SectionTitle>
            <SettingRow label="Export Tax Data" desc="Download all your data as JSON">
              <button style={{ padding: "5px 12px", background: COLORS.surface, border: `1px solid ${COLORS.border}`,
                borderRadius: 6, color: COLORS.textSecondary, fontSize: 11, fontFamily: "'DM Mono',monospace", cursor: "pointer" }}>
                EXPORT
              </button>
            </SettingRow>
            <SettingRow label="Delete Account" desc="Permanently remove all data">
              <button style={{ padding: "5px 12px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)",
                borderRadius: 6, color: COLORS.red, fontSize: 11, fontFamily: "'DM Mono',monospace", cursor: "pointer" }}>
                DELETE
              </button>
            </SettingRow>
          </Card>

          <button style={{ marginTop: 14, width: "100%", padding: "12px", background: COLORS.surface, border: `1px solid ${COLORS.border}`,
            borderRadius: 9, color: COLORS.textSecondary, fontSize: 12, fontFamily: "'DM Mono',monospace", cursor: "pointer", letterSpacing: "0.05em" }}>
            ⎋ SIGN OUT
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// RIGHT CHAT PANEL
// ═══════════════════════════════════════════════════════════════

const RightChatPanel = ({ open, setOpen }) => {
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMessages(m => [...m, { id: Date.now(), role: "user", text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages(m => [...m, {
        id: Date.now() + 1, role: "ai", confidence: 0.88,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: "I've analyzed your query using D_Duct's RAG engine. Based on your uploaded documents and current ITR guidelines, I can provide personalized recommendations. Shall I generate a detailed breakdown?",
        sources: ["CBDT Circular 2024"],
      }]);
    }, 1800);
  };

  return (
    <>
      {/* Toggle tab */}
      <div style={{
        position: "fixed", right: open ? 380 : 0, top: "50%", transform: "translateY(-50%)",
        transition: "right 0.35s cubic-bezier(0.4,0,0.2,1)", zIndex: 50,
      }}>
        <div onClick={() => setOpen(!open)} style={{
          width: 24, height: 68, background: "rgba(10,14,24,0.96)", backdropFilter: "blur(10px)",
          border: `1px solid ${COLORS.border}`, borderRight: "none", borderRadius: "8px 0 0 8px",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: 4, cursor: "pointer", transition: "background 0.15s",
        }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(59,130,246,0.15)"}
          onMouseLeave={e => e.currentTarget.style.background = "rgba(10,14,24,0.96)"}
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeLinecap="round">
            {open ? <polyline points="9 18 15 12 9 6" /> : <polyline points="15 18 9 12 15 6" />}
          </svg>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </div>
      </div>

      {/* Panel */}
      <div style={{
        position: "fixed", right: open ? 0 : -380, top: 0, bottom: 0, width: 380,
        background: "rgba(7,9,15,0.98)", backdropFilter: "blur(24px)",
        borderLeft: `1px solid ${COLORS.border}`, display: "flex", flexDirection: "column",
        zIndex: 40, transition: "right 0.35s cubic-bezier(0.4,0,0.2,1)",
      }}>
        {/* Header */}
        <div style={{ padding: "15px 16px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>✦</div>
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 13, fontWeight: 700, color: COLORS.textPrimary }}>AI Tax Copilot</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: "'DM Mono',monospace", fontSize: 9, color: COLORS.green }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: COLORS.green, boxShadow: "0 0 5px rgba(74,222,128,0.6)" }} />
                ONLINE · RAG ENGINE
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {["↺", "⬡"].map(icon => (
              <div key={icon} style={{ width: 27, height: 27, borderRadius: 7, background: COLORS.surface, border: `1px solid ${COLORS.border}`,
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 11, color: COLORS.textMuted }}>
                {icon}
              </div>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map(msg => (
            <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start", gap: 4 }}>
              {msg.role === "ai" && msg.confidence && (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, background: "rgba(74,222,128,0.07)", border: "1px solid rgba(74,222,128,0.15)", borderRadius: 4, padding: "1px 6px" }}>
                    <div style={{ width: 3, height: 3, borderRadius: "50%", background: COLORS.green }} />
                    <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 8, color: COLORS.green }}>{Math.round(msg.confidence * 100)}%</span>
                  </div>
                </div>
              )}
              <div style={{
                maxWidth: "85%", padding: "9px 12px", borderRadius: 11, fontSize: 12, lineHeight: 1.6,
                borderBottomRightRadius: msg.role === "user" ? 3 : 11,
                borderBottomLeftRadius: msg.role === "ai" ? 3 : 11,
                background: msg.role === "user" ? "linear-gradient(135deg,rgba(59,130,246,0.28),rgba(139,92,246,0.18))" : COLORS.surface,
                border: `1px solid ${msg.role === "user" ? "rgba(59,130,246,0.25)" : COLORS.border}`,
                color: "rgba(255,255,255,0.82)", fontFamily: "'DM Sans',sans-serif", fontWeight: 300,
              }}>
                {msg.text}
              </div>
              {msg.sources && (
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {msg.sources.map(s => (
                    <span key={s} style={{ fontFamily: "'DM Mono',monospace", fontSize: 8, color: COLORS.blue,
                      background: "rgba(59,130,246,0.07)", border: "1px solid rgba(59,130,246,0.15)", padding: "1px 6px", borderRadius: 3 }}>
                      ⊕ {s}
                    </span>
                  ))}
                </div>
              )}
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 8, color: COLORS.textMuted }}>{msg.time}</span>
            </div>
          ))}
          {typing && (
            <div style={{ display: "flex", gap: 4, padding: "10px 12px", background: COLORS.surface,
              border: `1px solid ${COLORS.border}`, borderRadius: "11px 11px 11px 3px", width: "fit-content" }}>
              {[0, 200, 400].map(d => (
                <div key={d} style={{ width: 4, height: 4, borderRadius: "50%", background: "rgba(255,255,255,0.3)", animation: `typingBounce 1.2s ${d}ms infinite` }} />
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div style={{ padding: 12, borderTop: `1px solid ${COLORS.border}`, flexShrink: 0 }}>
          <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "9px 12px",
            transition: "border-color 0.2s" }}
            onFocus={e => e.currentTarget.style.borderColor = "rgba(59,130,246,0.3)"}
            onBlur={e => e.currentTarget.style.borderColor = COLORS.border}
          >
            <textarea value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }}}
              placeholder="Ask about deductions, deadlines…"
              style={{ width: "100%", background: "transparent", border: "none", outline: "none",
                color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "'DM Sans',sans-serif",
                fontWeight: 300, resize: "none", lineHeight: 1.5, minHeight: 36 }} rows={2} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
              <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 9, color: COLORS.textMuted }}>⇪ Attach</span>
              <button onClick={send} style={{ width: 28, height: 28, borderRadius: 7,
                background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", border: "none",
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
          <div style={{ textAlign: "center", fontFamily: "'DM Mono',monospace", fontSize: 8, color: "rgba(255,255,255,0.1)", marginTop: 7, letterSpacing: "0.04em" }}>
            ↵ SEND · SHIFT+↵ NEW LINE
          </div>
        </div>
      </div>
    </>
  );
};

// ═══════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════

export default function DDuct() {
  const [page, setPage] = useState("dashboard");
  const [chatOpen, setChatOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const navigate = useCallback((p) => setPage(p), []);

  const renderPage = () => {
    switch (page) {
      case "dashboard":   return <DashboardPage navigate={navigate} />;
      case "chat":        return <ChatPage />;
      case "profile":     return <ProfilePage />;
      case "deductions":  return <DeductionsPage />;
      case "compliance":  return <CompliancePage />;
      case "documents":   return <DocumentsPage />;
      case "settings":    return <SettingsPage />;
      default:            return <DashboardPage navigate={navigate} />;
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #07090F; overflow: hidden; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.07); border-radius: 2px; }
        select option { background: #0d1220; color: #e2e8f0; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }
        @keyframes typingBounce { 0%,60%,100% { transform: translateY(0); opacity: 0.3; } 30% { transform: translateY(-5px); opacity: 1; } }
      `}</style>

      <div style={{ display: "flex", height: "100vh", width: "100vw", background: "#07090F", color: "#e2e8f0", overflow: "hidden", position: "relative" }}>
        {/* Ambient glow */}
        <div style={{ position: "fixed", top: -300, left: "40%", width: 700, height: 600,
          background: "radial-gradient(ellipse, rgba(59,130,246,0.05) 0%, transparent 65%)", pointerEvents: "none", zIndex: 0 }} />

        {/* ── LEFT SIDEBAR ── */}
        <aside style={{
          width: sidebarCollapsed ? 58 : 196, transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
          background: "rgba(255,255,255,0.018)", borderRight: `1px solid ${COLORS.border}`,
          display: "flex", flexDirection: "column", zIndex: 10, flexShrink: 0, overflow: "hidden",
        }}>
          {/* Logo */}
          <div onClick={() => setSidebarCollapsed(!sidebarCollapsed)} style={{
            padding: "18px 14px 14px", borderBottom: `1px solid ${COLORS.border}`,
            display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
          }}>
            <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", borderRadius: 7,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11,
              fontFamily: "'DM Mono',monospace", color: "white", fontWeight: 500, flexShrink: 0 }}>D_</div>
            <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, color: "#f1f5f9",
              letterSpacing: "-0.02em", whiteSpace: "nowrap", opacity: sidebarCollapsed ? 0 : 1, transition: "opacity 0.2s" }}>
              D<span style={{ color: COLORS.blue }}>_</span>Duct
            </span>
          </div>

          {/* Nav */}
          <nav style={{ flex: 1, padding: "10px 7px", display: "flex", flexDirection: "column", gap: 2 }}>
            {NAV.map(item => (
              <div key={item.id} onClick={() => setPage(item.id)}
                title={sidebarCollapsed ? item.label : ""}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "8px 9px",
                  borderRadius: 8, cursor: "pointer", transition: "all 0.15s", whiteSpace: "nowrap",
                  background: page === item.id ? "rgba(59,130,246,0.1)" : "transparent",
                  border: `1px solid ${page === item.id ? "rgba(59,130,246,0.2)" : "transparent"}`,
                }}
                onMouseEnter={e => { if (page !== item.id) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={e => { if (page !== item.id) e.currentTarget.style.background = "transparent"; }}
              >
                <span style={{ fontSize: 13, width: 20, textAlign: "center", flexShrink: 0,
                  color: page === item.id ? COLORS.blue : "rgba(255,255,255,0.38)" }}>
                  {item.icon}
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 400, color: page === item.id ? "#93c5fd" : "rgba(255,255,255,0.5)",
                  opacity: sidebarCollapsed ? 0 : 1, transition: "opacity 0.2s" }}>
                  {item.label}
                </span>
              </div>
            ))}
          </nav>

          {/* User */}
          <div style={{ padding: "10px 7px", borderTop: `1px solid ${COLORS.border}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "7px 9px", borderRadius: 8, cursor: "pointer" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <div style={{ width: 26, height: 26, borderRadius: 6, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10,
                fontFamily: "'DM Mono',monospace", color: "white", flexShrink: 0 }}>AK</div>
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", whiteSpace: "nowrap",
                opacity: sidebarCollapsed ? 0 : 1, transition: "opacity 0.2s" }}>Aditya Kumar</span>
            </div>
          </div>
        </aside>

        {/* ── CENTER WORKSPACE ── */}
        <main style={{
          flex: 1, overflowY: "auto", padding: "28px 28px",
          paddingRight: chatOpen ? "calc(28px + 380px)" : 28,
          transition: "padding-right 0.35s cubic-bezier(0.4,0,0.2,1)",
          zIndex: 1, minWidth: 0,
        }}>
          {renderPage()}
        </main>

        {/* ── RIGHT CHAT PANEL ── */}
        <RightChatPanel open={chatOpen} setOpen={setChatOpen} />
      </div>
    </>
  );
}
