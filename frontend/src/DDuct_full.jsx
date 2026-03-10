import { useState, useRef, useEffect } from "react";
import { login as apiLogin, getDashboard, getDeductions, getProfile, sendChatMessage } from "./api";

// ═══════════════════════════════════════
// DESIGN TOKENS — LIGHT THEME
// ═══════════════════════════════════════
const T = {
  bg: "#F5F4F0",
  bgAlt: "#ECEAE4",
  surface: "#FFFFFF",
  surfaceHover: "#F9F8F6",
  border: "#E2DDD6",
  borderStrong: "#C8C1B8",
  blue: "#2563EB",
  blueLight: "#EFF6FF",
  purple: "#7C3AED",
  purpleLight: "#F5F3FF",
  green: "#16A34A",
  greenLight: "#F0FDF4",
  amber: "#D97706",
  amberLight: "#FFFBEB",
  red: "#DC2626",
  redLight: "#FEF2F2",
  textPrimary: "#1A1714",
  textSecondary: "#6B6560",
  textMuted: "#9E9890",
  textInverse: "#FFFFFF",
  grad: "linear-gradient(135deg, #2563EB, #7C3AED)",
  gradLight: "linear-gradient(135deg, #EFF6FF, #F5F3FF)",
  shadow: "0 1px 4px rgba(0,0,0,0.07), 0 0 0 1px rgba(0,0,0,0.04)",
  shadowMd: "0 4px 16px rgba(0,0,0,0.09)",
  shadowLg: "0 12px 40px rgba(0,0,0,0.13)",
};

// ═══════════════════════════════════════
// MOCK DATA
// ═══════════════════════════════════════
const DEDUCTION_CARDS = [
  { code:"80C", title:"Section 80C", desc:"ELSS, PPF, LIC, NSC, EPF — reduce taxable income by up to ₹1.5L", claimed:95000, total:150000, saved:"₹17,160", status:"Partial", eligible:true, color:T.blue, items:["ELSS Mutual Funds","PPF Contributions","LIC Premium","NSC","5yr Bank FD"] },
  { code:"80D", title:"Health Insurance", desc:"Premiums for self, family, and senior citizen parents", claimed:25000, total:75000, saved:"₹7,800", status:"Unclaimed", eligible:true, color:T.purple, items:["Self & Family: ₹25,000","Senior Citizen Parents: ₹50,000"] },
  { code:"HRA", title:"House Rent Allowance", desc:"Rent exemption if HRA is part of salary structure", claimed:84000, total:84000, saved:"₹26,208", status:"Claimed", eligible:true, color:T.green, items:["40–50% of basic salary","Actual rent paid","Rent minus 10% of salary"] },
  { code:"NPS", title:"NPS — Section 80CCD", desc:"Additional ₹50,000 deduction over 80C limit", claimed:0, total:50000, saved:"₹15,600", status:"Unclaimed", eligible:true, color:"#0891B2", items:["Over and above 80C limit","Employer NPS separate","Tax-deferred growth"] },
  { code:"80E", title:"Education Loan", desc:"Interest on education loans — no upper limit, 8 years", claimed:0, total:30000, saved:"₹9,360", status:"Unclaimed", eligible:false, color:T.amber, items:["Interest portion only","For self, spouse, or children","8 consecutive years"] },
  { code:"80G", title:"Donations", desc:"Contributions to PM Relief Fund and approved charities", claimed:0, total:10000, saved:"₹3,120", status:"Unclaimed", eligible:true, color:"#DB2777", items:["50%–100% deduction","Approved institutions only","Cash limit: ₹2,000"] },
];
const DEADLINES = [
  { label:"Advance Tax Q4", date:"Mar 15, 2025", days:6, urgent:true },
  { label:"Form 16 from Employer", date:"Jun 15, 2025", days:98, urgent:false },
  { label:"ITR Filing Deadline", date:"Jul 31, 2025", days:144, urgent:false },
  { label:"Advance Tax Q1", date:"Jun 15, 2025", days:98, urgent:false },
];
const DOCS = [
  { name:"Form 16 — FY2024.pdf", type:"pdf", tag:"Income", date:"Jan 28", status:"Verified", size:"284 KB" },
  { name:"80C Investments.pdf", type:"pdf", tag:"Investment", date:"Feb 14", status:"Verified", size:"432 KB" },
  { name:"Rent Receipts 2024.pdf", type:"pdf", tag:"HRA", date:"Feb 20", status:"Verified", size:"876 KB" },
  { name:"Receipts Q4.zip", type:"zip", tag:"Receipts", date:"Mar 01", status:"Processing", size:"2.1 MB" },
  { name:"Health Insurance.pdf", type:"pdf", tag:"Insurance", date:"Mar 05", status:"Verified", size:"198 KB" },
];
const INCOME_MONTHLY = [
  {m:"Apr",inc:72,tax:18},{m:"May",inc:68,tax:17},{m:"Jun",inc:85,tax:22},
  {m:"Jul",inc:91,tax:24},{m:"Aug",inc:78,tax:20},{m:"Sep",inc:95,tax:25},
  {m:"Oct",inc:88,tax:23},{m:"Nov",inc:102,tax:27},{m:"Dec",inc:97,tax:26},
];
const INIT_MSGS = [
  {id:1,role:"ai",text:"Welcome to D_Duct! I've analyzed your FY 2024–25 profile. You have 3 unclaimed deductions worth ₹4.2L. Shall I walk you through them?",time:"09:41",conf:0.96,sources:["ITR Guidelines 2024"]},
  {id:2,role:"user",text:"Yes, show me what I'm missing.",time:"09:42"},
  {id:3,role:"ai",text:"Based on your profile: 80D Health Insurance (₹7,800 savings), NPS 80CCD (₹15,600 savings), and Section 80G donations (₹3,120 savings). Total unclaimed: ₹26,520 in tax savings.",time:"09:43",conf:0.91,sources:["Section 80D","Section 80CCD(1B)","Section 80G"]},
];

// ═══════════════════════════════════════
// REUSABLE COMPONENTS
// ═══════════════════════════════════════
const Badge = ({label,color="blue"}) => {
  const map = {
    blue:{bg:T.blueLight,text:T.blue,dot:T.blue},
    green:{bg:T.greenLight,text:T.green,dot:T.green},
    amber:{bg:T.amberLight,text:T.amber,dot:T.amber},
    red:{bg:T.redLight,text:T.red,dot:T.red},
    purple:{bg:T.purpleLight,text:T.purple,dot:T.purple},
    gray:{bg:"#F3F4F6",text:"#6B7280",dot:"#9CA3AF"},
  };
  const c=map[color]||map.blue;
  return <span style={{background:c.bg,color:c.text,fontSize:10,fontFamily:"'DM Mono',monospace",letterSpacing:"0.06em",padding:"2px 8px",borderRadius:4,display:"inline-flex",alignItems:"center",gap:5,fontWeight:500}}>
    <span style={{width:5,height:5,borderRadius:"50%",background:c.dot}}/>
    {label}
  </span>;
};
const sColor=(s)=>({Verified:"green",Processing:"amber",Claimed:"green",Partial:"amber",Unclaimed:"blue","Review Needed":"red"}[s]||"gray");

const Card=({children,style={}})=>(
  <div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,padding:"18px 20px",boxShadow:T.shadow,...style}}>
    {children}
  </div>
);
const SecHead=({children,action})=>(
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
    <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,fontWeight:600,color:T.textMuted,letterSpacing:"0.1em",textTransform:"uppercase"}}>{children}</span>
    {action&&<span style={{fontSize:11,fontFamily:"'DM Mono',monospace",color:T.blue,cursor:"pointer"}}>{action}</span>}
  </div>
);
const ProgBar=({value,max,color=T.blue,height=5})=>(
  <div style={{height,background:T.bgAlt,borderRadius:3,overflow:"hidden"}}>
    <div style={{height:"100%",width:`${Math.min(100,(value/max)*100)}%`,background:color,borderRadius:3,transition:"width 0.8s cubic-bezier(0.4,0,0.2,1)"}}/>
  </div>
);
const Input=({label,type="text",placeholder,value,onChange,mono=false})=>(
  <div style={{marginBottom:16}}>
    {label&&<label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:10,fontWeight:600,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:6}}>{label}</label>}
    <input type={type} placeholder={placeholder} value={value} onChange={onChange}
      style={{width:"100%",background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,padding:"10px 13px",fontSize:13,fontFamily:mono?"'DM Mono',monospace":"'DM Sans',sans-serif",color:T.textPrimary,outline:"none",transition:"border-color 0.15s"}}
      onFocus={e=>e.target.style.borderColor=T.blue}
      onBlur={e=>e.target.style.borderColor=T.border}
    />
  </div>
);
const Btn=({children,onClick,variant="primary",size="md",full=false,style={}})=>{
  const base={border:"none",cursor:"pointer",fontFamily:"'DM Mono',monospace",letterSpacing:"0.05em",fontWeight:500,transition:"all 0.15s",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,...style};
  const sizes={sm:{padding:"6px 14px",fontSize:11,borderRadius:7},md:{padding:"10px 20px",fontSize:12,borderRadius:9},lg:{padding:"13px 28px",fontSize:13,borderRadius:10}};
  const variants={
    primary:{background:T.grad,color:"#fff",boxShadow:"0 2px 8px rgba(37,99,235,0.3)"},
    outline:{background:T.surface,color:T.blue,border:`1px solid ${T.border}`},
    ghost:{background:"transparent",color:T.textSecondary},
    danger:{background:T.redLight,color:T.red,border:`1px solid rgba(220,38,38,0.2)`},
  };
  return <button onClick={onClick} style={{...base,...sizes[size],...variants[variant],width:full?"100%":"auto"}}>{children}</button>;
};

// Mini bar chart SVG
const BarChart=({data})=>{
  const max=Math.max(...data.map(d=>d.inc));
  const W=480,H=100,pad=20,bw=(W-pad*2)/data.length-5;
  return <svg width="100%" viewBox={`0 0 ${W} ${H+24}`} style={{overflow:"visible"}}>
    <defs>
      <linearGradient id="bgi" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.blue} stopOpacity="0.9"/><stop offset="100%" stopColor={T.blue} stopOpacity="0.3"/></linearGradient>
      <linearGradient id="bgt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.purple} stopOpacity="0.85"/><stop offset="100%" stopColor={T.purple} stopOpacity="0.3"/></linearGradient>
    </defs>
    {data.map((d,i)=>{const x=pad+i*((W-pad*2)/data.length);const ih=(d.inc/max)*H;const th=(d.tax/max)*H;return(<g key={i}><rect x={x} y={H-ih} width={bw*0.52} height={ih} rx={3} fill="url(#bgi)"/><rect x={x+bw*0.55} y={H-th} width={bw*0.52} height={th} rx={3} fill="url(#bgt)"/><text x={x+bw*0.53} y={H+16} textAnchor="middle" fill={T.textMuted} fontSize={9} fontFamily="DM Mono,monospace">{d.m}</text></g>);})}
    <circle cx={pad} cy={H+24} r={4} fill={T.blue}/><text x={pad+8} y={H+28} fill={T.textMuted} fontSize={9} fontFamily="DM Mono,monospace">Income</text>
    <circle cx={pad+65} cy={H+24} r={4} fill={T.purple}/><text x={pad+73} y={H+28} fill={T.textMuted} fontSize={9} fontFamily="DM Mono,monospace">Tax</text>
  </svg>;
};

// Donut
const Donut=({pct,color=T.blue,size=90,label})=>{
  const r=36,c=50,circ=2*Math.PI*r,fill=(pct/100)*circ;
  return <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx={c} cy={c} r={r} fill="none" stroke={T.bgAlt} strokeWidth={11}/>
    <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={11}
      strokeDasharray={`${fill} ${circ-fill}`} strokeLinecap="round"
      style={{transform:"rotate(-90deg)",transformOrigin:"50% 50%"}}/>
    <text x={c} y={c+1} textAnchor="middle" dominantBaseline="middle" fill={T.textPrimary} fontSize={15} fontWeight="700" fontFamily="Syne,sans-serif">{pct}</text>
    {label&&<text x={c} y={c+13} textAnchor="middle" fill={T.textMuted} fontSize={8} fontFamily="DM Mono,monospace">{label}</text>}
  </svg>;
};

// ═══════════════════════════════════════
// AUTH PAGES
// ═══════════════════════════════════════
const LoginPage=({onLogin,goSignup})=>{
  const [email,setEmail]=useState("");const [pw,setPw]=useState("");const [forgot,setForgot]=useState(false);
  return(
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",alignItems:"stretch",fontFamily:"'DM Sans',sans-serif"}}>
      {/* Left brand panel */}
      <div style={{width:"45%",background:T.textPrimary,padding:"48px 56px",display:"flex",flexDirection:"column",justifyContent:"space-between",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-100,right:-100,width:400,height:400,borderRadius:"50%",background:"radial-gradient(circle,rgba(37,99,235,0.15),transparent 70%)"}}/>
        <div style={{position:"absolute",bottom:-80,left:-80,width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,rgba(124,58,237,0.12),transparent 70%)"}}/>
        <div style={{position:"relative"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:64}}>
            <div style={{width:32,height:32,background:T.grad,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontFamily:"'DM Mono',monospace",color:"#fff",fontWeight:600}}>D_</div>
            <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:18,color:"#fff",letterSpacing:"-0.02em"}}>D<span style={{color:"#60A5FA"}}>_</span>Duct</span>
          </div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:32,fontWeight:800,color:"#fff",lineHeight:1.2,letterSpacing:"-0.03em",marginBottom:20}}>
            Know your tax.<br/>Own your money.
          </div>
          <p style={{fontSize:14,color:"rgba(255,255,255,0.55)",lineHeight:1.7,maxWidth:320}}>
            D_Duct is an AI Tax Copilot for Indian taxpayers. Get your exact tax figure, compare regimes, and find every deduction you qualify for — in under 10 minutes.
          </p>
          <div style={{marginTop:40,display:"flex",flexDirection:"column",gap:14}}>
            {["🔒 PAN & Aadhaar never sent to AI — field-encrypted","🏦 Data stored in AWS Mumbai (ap-south-1)","✓ 50,000+ Indian taxpayers trust D_Duct"].map(t=>(
              <div key={t} style={{fontSize:12,color:"rgba(255,255,255,0.6)",fontFamily:"'DM Mono',monospace",letterSpacing:"0.02em"}}>{t}</div>
            ))}
          </div>
        </div>
        <div style={{position:"relative",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:14,padding:"18px 20px"}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(255,255,255,0.4)",marginBottom:10,letterSpacing:"0.06em"}}>LIVE COMPARISON — FY 2024–25</div>
          <div style={{display:"flex",gap:20}}>
            <div><div style={{fontSize:10,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginBottom:4}}>OLD REGIME</div><div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:700,color:"rgba(255,255,255,0.7)"}}>₹1,05,600</div></div>
            <div style={{width:1,background:"rgba(255,255,255,0.1)"}}/>
            <div><div style={{fontSize:10,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginBottom:4}}>NEW REGIME ✓</div><div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:700,color:"#60A5FA"}}>₹88,400</div></div>
          </div>
          <div style={{marginTop:10,fontSize:11,color:"#4ADE80",fontFamily:"'DM Mono',monospace"}}>↓ Save ₹17,200 by choosing New Regime</div>
        </div>
      </div>

      {/* Right form panel */}
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"48px"}}>
        <div style={{width:"100%",maxWidth:400}}>
          {!forgot?(
            <>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em",marginBottom:6}}>Welcome back</div>
              <div style={{fontSize:13,color:T.textSecondary,marginBottom:36}}>Sign in to your D_Duct account</div>
              <Input label="Email Address" type="email" placeholder="you@email.com" value={email} onChange={e=>setEmail(e.target.value)}/>
              <Input label="Password" type="password" placeholder="••••••••" value={pw} onChange={e=>setPw(e.target.value)}/>
              <div style={{display:"flex",justifyContent:"flex-end",marginBottom:24,marginTop:-8}}>
                <span onClick={()=>setForgot(true)} style={{fontSize:12,color:T.blue,cursor:"pointer",fontFamily:"'DM Mono',monospace"}}>Forgot password?</span>
              </div>
              <Btn onClick={()=>onLogin(email,pw)} full size="lg">Sign In →</Btn>
              <div style={{textAlign:"center",margin:"20px 0",color:T.textMuted,fontSize:12,fontFamily:"'DM Mono',monospace"}}>— or —</div>
              <button style={{width:"100%",padding:"10px 20px",background:T.surface,border:`1px solid ${T.border}`,borderRadius:9,fontSize:13,fontFamily:"'DM Sans',sans-serif",color:T.textPrimary,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
                <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Continue with Google
              </button>
              <div style={{textAlign:"center",marginTop:24,fontSize:13,color:T.textSecondary}}>
                Don't have an account?{" "}
                <span onClick={goSignup} style={{color:T.blue,cursor:"pointer",fontFamily:"'DM Mono',monospace",fontWeight:500}}>Sign Up</span>
              </div>
            </>
          ):(
            <>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em",marginBottom:6}}>Reset password</div>
              <div style={{fontSize:13,color:T.textSecondary,marginBottom:36}}>We'll send a reset link to your email</div>
              <Input label="Email Address" type="email" placeholder="you@email.com" value={email} onChange={e=>setEmail(e.target.value)}/>
              <Btn onClick={()=>setForgot(false)} full size="lg" style={{marginBottom:16}}>Send Reset Link</Btn>
              <div style={{textAlign:"center"}}><span onClick={()=>setForgot(false)} style={{fontSize:12,color:T.blue,cursor:"pointer",fontFamily:"'DM Mono',monospace"}}>← Back to Sign In</span></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const SignupPage=({onSignup,goLogin})=>{
  const [step,setStep]=useState(1);const [type,setType]=useState("");
  const types=[{id:"salaried",icon:"💼",label:"Salaried"},{id:"freelance",icon:"💻",label:"Freelancer"},{id:"business",icon:"🏢",label:"Business"},{id:"first",icon:"🎓",label:"First-time Filer"}];
  return(
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",alignItems:"stretch",fontFamily:"'DM Sans',sans-serif"}}>
      <div style={{width:"40%",background:T.textPrimary,padding:"48px 56px",display:"flex",flexDirection:"column",gap:40,position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-60,right:-60,width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,rgba(37,99,235,0.15),transparent 70%)"}}/>
        <div style={{display:"flex",alignItems:"center",gap:10,position:"relative"}}>
          <div style={{width:32,height:32,background:T.grad,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontFamily:"'DM Mono',monospace",color:"#fff",fontWeight:600}}>D_</div>
          <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:18,color:"#fff",letterSpacing:"-0.02em"}}>D<span style={{color:"#60A5FA"}}>_</span>Duct</span>
        </div>
        <div style={{position:"relative"}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,color:"#fff",lineHeight:1.2,letterSpacing:"-0.03em",marginBottom:16}}>Start knowing your taxes.</div>
          <div style={{display:"flex",flexDirection:"column",gap:24}}>
            {[{n:"01",t:"Create your account",d:"Basic identity + secure password"},
              {n:"02",t:"Build your tax profile",d:"Income type, ranges, deductions"},
              {n:"03",t:"Secure & go",d:"OTP verify + MFA (optional)"}].map((s,i)=>(
              <div key={i} style={{display:"flex",gap:14,alignItems:"flex-start"}}>
                <div style={{width:28,height:28,borderRadius:7,background:step>i?"rgba(96,165,250,0.2)":step===i+1?T.grad:"rgba(255,255,255,0.07)",border:`1px solid ${step===i+1?"rgba(96,165,250,0.5)":"rgba(255,255,255,0.1)"}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:10,fontFamily:"'DM Mono',monospace",color:step===i+1?"#fff":"rgba(255,255,255,0.4)",fontWeight:600}}>
                  {step>i+1?"✓":s.n}
                </div>
                <div><div style={{fontSize:13,fontWeight:500,color:step===i+1?"#fff":"rgba(255,255,255,0.5)"}}>{s.t}</div><div style={{fontSize:11,color:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace",marginTop:2}}>{s.d}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"48px"}}>
        <div style={{width:"100%",maxWidth:420}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8}}>STEP {step} OF 3</div>
          {step===1&&(<>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:T.textPrimary,marginBottom:4}}>Create your account</div>
            <p style={{fontSize:13,color:T.textSecondary,marginBottom:28}}>Your financial data is encrypted and never shared.</p>
            <Input label="Full Name" placeholder="Aditya Kumar"/>
            <Input label="Email Address" type="email" placeholder="aditya@email.com"/>
            <Input label="Password" type="password" placeholder="At least 8 characters"/>
            <div style={{marginBottom:20}}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:6}}>Password Strength</div>
              <div style={{display:"flex",gap:4}}>{[1,2,3,4].map(i=><div key={i} style={{flex:1,height:4,borderRadius:2,background:i<=2?T.green:T.bgAlt}}/>)}</div>
            </div>
            <Btn onClick={()=>setStep(2)} full size="lg">Continue →</Btn>
            <div style={{textAlign:"center",marginTop:20,fontSize:13,color:T.textSecondary}}>Already have an account? <span onClick={goLogin} style={{color:T.blue,cursor:"pointer",fontFamily:"'DM Mono',monospace",fontWeight:500}}>Sign In</span></div>
          </>)}
          {step===2&&(<>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:T.textPrimary,marginBottom:4}}>Your tax profile</div>
            <p style={{fontSize:13,color:T.textSecondary,marginBottom:28}}>Help D_Duct personalize your experience.</p>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:10}}>Primary Income Type</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:24}}>
              {types.map(t=>(
                <div key={t.id} onClick={()=>setType(t.id)} style={{padding:"14px",background:type===t.id?T.blueLight:T.surface,border:`1px solid ${type===t.id?T.blue:T.border}`,borderRadius:10,cursor:"pointer",textAlign:"center",transition:"all 0.15s"}}>
                  <div style={{fontSize:22,marginBottom:5}}>{t.icon}</div>
                  <div style={{fontSize:12,fontWeight:500,color:type===t.id?T.blue:T.textPrimary}}>{t.label}</div>
                </div>
              ))}
            </div>
            <div style={{marginBottom:20}}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:10}}>Annual Income Range</div>
              <input type="range" min={0} max={7} defaultValue={3} style={{width:"100%",accentColor:T.blue}}/>
              <div style={{display:"flex",justifyContent:"space-between",fontFamily:"'DM Mono',monospace",fontSize:9,color:T.textMuted,marginTop:4}}>
                {["₹3L","₹5L","₹8L","₹12L","₹20L","₹30L","₹50L","₹1Cr+"].map(v=><span key={v}>{v}</span>)}
              </div>
            </div>
            <div style={{display:"flex",gap:10}}>
              <Btn onClick={()=>setStep(1)} variant="outline">← Back</Btn>
              <Btn onClick={()=>setStep(3)} full>Continue →</Btn>
            </div>
          </>)}
          {step===3&&(<>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:T.textPrimary,marginBottom:4}}>Secure your account</div>
            <p style={{fontSize:13,color:T.textSecondary,marginBottom:28}}>One last step — verify your mobile number.</p>
            <Input label="Mobile Number" type="tel" placeholder="+91 98765 43210"/>
            <div style={{marginBottom:24}}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8}}>Enter OTP</div>
              <div style={{display:"flex",gap:10}}>
                {[0,1,2,3,4,5].map(i=>(
                  <input key={i} maxLength={1} style={{width:"100%",padding:"12px 0",textAlign:"center",background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,fontSize:18,fontFamily:"'DM Mono',monospace",color:T.textPrimary,outline:"none"}}
                    onFocus={e=>e.target.style.borderColor=T.blue} onBlur={e=>e.target.style.borderColor=T.border}/>
                ))}
              </div>
            </div>
            <div style={{background:T.amberLight,border:`1px solid rgba(217,119,6,0.2)`,borderRadius:10,padding:"12px 16px",marginBottom:24,fontSize:12,color:T.amber,fontFamily:"'DM Mono',monospace"}}>
              MFA becomes mandatory when you upload PAN or Aadhaar documents.
            </div>
            <div style={{display:"flex",gap:10}}>
              <Btn onClick={()=>setStep(2)} variant="outline">← Back</Btn>
              <Btn onClick={onSignup} full>Create Account ✓</Btn>
            </div>
          </>)}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════
// INNER APP PAGES
// ═══════════════════════════════════════

// DASHBOARD
const DashboardPage=({nav,userId})=>{
  const [data,setData]=useState(null);

  useEffect(()=>{
    if(!userId) return;
    getDashboard(userId).then(setData).catch(()=>{});
  },[userId]);

  const grossIncome = data?.gross_income ?? 1020000;
  const estimatedTax = data?.estimated_tax ?? 88400;
  const deductionsTotal = data?.deductions_total ?? 420000;
  const estimatedRefund = data?.estimated_refund ?? 62400;
  const regimeRecommendation = data?.regime_recommendation === "old" ? "Old Regime" : "New Regime";
  const monthlyChart = data?.monthly_income_chart ?? INCOME_MONTHLY;

  return(
  <div style={{animation:"fadeUp 0.3s ease"}}>
    <div style={{marginBottom:28}}>
      <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Overview</div>
      <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4,letterSpacing:"0.04em"}}>FISCAL YEAR 2024–25 · LAST SYNCED 2H AGO</div>
    </div>

    {/* Tax Health Score */}
    <Card style={{marginBottom:16,background:T.grad,border:"none",color:"#fff"}}>
      <div style={{display:"flex",alignItems:"center",gap:24}}>
        <Donut pct={71} color="#60A5FA" size={100} label="HEALTH"/>
        <div style={{flex:1}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(255,255,255,0.6)",letterSpacing:"0.1em",marginBottom:6}}>TAX HEALTH SCORE</div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,color:"#fff",marginBottom:8}}>71 — Good</div>
          <div style={{fontSize:12,color:"rgba(255,255,255,0.75)",marginBottom:14}}>3 actions to reach 85 and maximize your savings</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {["+6pts: Invest ₹55K more in 80C","+5pts: Upload Form 16","+3pts: Consider New Regime"].map(a=>(
              <div key={a} style={{background:"rgba(255,255,255,0.15)",borderRadius:20,padding:"4px 12px",fontSize:11,fontFamily:"'DM Mono',monospace",color:"#fff",cursor:"pointer"}}>{a}</div>
            ))}
          </div>
        </div>
        <div style={{background:"rgba(255,255,255,0.1)",borderRadius:12,padding:"16px 20px",minWidth:160}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(255,255,255,0.6)",marginBottom:6}}>REGIME RECOMMENDATION</div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:700,color:"#fff",marginBottom:4}}>{regimeRecommendation}</div>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"#4ADE80"}}>Estimated tax: ₹{Math.round(estimatedTax).toLocaleString("en-IN")}</div>
        </div>
      </div>
    </Card>

    {/* KPIs */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:16}}>
        {[
        {label:"GROSS INCOME",v:`₹${grossIncome.toLocaleString("en-IN")}`,d:"FY 2024–25",dc:T.blue},
        {label:"TOTAL TAX",v:`₹${Math.round(estimatedTax).toLocaleString("en-IN")}`,d:"Estimated tax",dc:T.purple},
        {label:"DEDUCTIONS",v:`₹${Math.round(deductionsTotal).toLocaleString("en-IN")}`,d:"Claimed deductions",dc:T.amber},
        {label:"EST. REFUND",v:`₹${Math.round(estimatedRefund).toLocaleString("en-IN")}`,d:"Approximate refund",dc:T.green},
      ].map(k=>(
        <Card key={k.label} style={{padding:"16px 18px"}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.08em",marginBottom:8}}>{k.label}</div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:700,color:T.textPrimary,letterSpacing:"-0.03em"}}>{k.v}</div>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:k.dc,marginTop:4}}>{k.d}</div>
        </Card>
      ))}
    </div>

    {/* Charts + Regime */}
    <div style={{display:"grid",gridTemplateColumns:"1.5fr 1fr",gap:14,marginBottom:16}}>
      <Card>
        <SecHead>Income vs Tax (Monthly)</SecHead>
        <BarChart data={monthlyChart}/>
      </Card>
      <Card>
        <SecHead>Old vs New Regime</SecHead>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {[
            {label:"Old Regime",tax:"",rate:"",active:regimeRecommendation==="Old Regime"},
            {label:"New Regime",tax:"",rate:"",active:regimeRecommendation==="New Regime"},
          ].map(r=>(
            <div key={r.label} style={{background:r.active?T.blueLight:T.bg,border:`1px solid ${r.active?T.blue:T.border}`,borderRadius:10,padding:"14px 16px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <span style={{fontSize:12,fontWeight:500,color:r.active?T.blue:T.textSecondary}}>{r.label}</span>
                {r.active&&<Badge label="Recommended" color="blue"/>}
              </div>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:700,color:r.active?T.blue:T.textPrimary}}>
                {r.label===regimeRecommendation ? `₹${Math.round(estimatedTax).toLocaleString("en-IN")}` : "—"}
              </div>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginTop:2}}>{r.label===regimeRecommendation?"Recommended regime":"Alternative"}</div>
            </div>
          ))}
          <div style={{background:T.greenLight,border:`1px solid rgba(22,163,74,0.2)`,borderRadius:8,padding:"10px 14px",fontFamily:"'DM Mono',monospace",fontSize:11,color:T.green}}>
            Tax estimate uses most beneficial regime based on your current profile.
          </div>
        </div>
      </Card>
    </div>

    {/* Deductions + Deadlines */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
      <Card>
        <SecHead action={<span onClick={()=>nav("deductions")} style={{cursor:"pointer"}}>View all →</span>}>Deduction Opportunities</SecHead>
        {DEDUCTION_CARDS.slice(0,4).map(d=>(
          <div key={d.code} style={{marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
              <span style={{fontSize:12.5,color:T.textPrimary}}>{d.title}</span>
              <div style={{display:"flex",gap:6,alignItems:"center"}}><Badge label={d.status} color={sColor(d.status)}/><span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.green}}>{d.saved}</span></div>
            </div>
            <ProgBar value={d.claimed} max={d.total} color={d.color}/>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginTop:4}}>₹{(d.claimed/1000).toFixed(0)}K used of ₹{(d.total/1000).toFixed(0)}K</div>
          </div>
        ))}
      </Card>
      <Card>
        <SecHead action={<span onClick={()=>nav("compliance")} style={{cursor:"pointer"}}>View all →</span>}>Upcoming Deadlines</SecHead>
        {DEADLINES.map(d=>(
          <div key={d.label} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 0",borderBottom:`1px solid ${T.border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              {d.urgent&&<div style={{width:7,height:7,borderRadius:"50%",background:T.red,boxShadow:`0 0 6px rgba(220,38,38,0.5)`,animation:"pulse 2s infinite",flexShrink:0}}/>}
              <span style={{fontSize:12.5,color:T.textPrimary}}>{d.label}</span>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:d.urgent?T.red:T.textMuted}}>{d.date}</div>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.textMuted}}>{d.days}d left</div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  </div>
);}

// CHAT (full page)
const ChatPage=({userId})=>{
  const [msgs,setMsgs]=useState(INIT_MSGS);const [input,setInput]=useState("");const [typing,setTyping]=useState(false);const endRef=useRef(null);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"})},[msgs,typing]);
  const send=()=>{
    const text=input.trim();if(!text)return;
    setMsgs(m=>[...m,{id:Date.now(),role:"user",text,time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}]);
    setInput("");setTyping(true);
    if(!userId){setTyping(false);return;}
    sendChatMessage(userId,text)
      .then(res=>{
        setTyping(false);
        setMsgs(m=>[...m,{
          id:Date.now()+1,
          role:"ai",
          text:res.answer,
          time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),
          conf:res.confidence,
          sources:(res.sources||[]).map(s=>s.url||s.section||"Source")
        }]);
      })
      .catch(()=>{
        setTyping(false);
      });
  };
  const chips=["Compare regimes","Show deductions","Advance tax","Calculate HRA","Upload Form 16"];
  return(
    <div style={{display:"flex",height:"calc(100vh - 60px)",animation:"fadeUp 0.3s ease"}}>
      <div style={{flex:1,display:"flex",flexDirection:"column"}}>
        <div style={{padding:"0 0 20px"}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>AI Tax Chat</div>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>RAG-GROUNDED · FY 2024–25 RULES · SOURCES VISIBLE</div>
        </div>

        {/* Messages */}
        <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column",gap:16,paddingRight:8}}>
          {msgs.map(m=>(
            <div key={m.id} style={{display:"flex",flexDirection:"column",alignItems:m.role==="user"?"flex-end":"flex-start",gap:5}}>
              {m.role==="ai"&&(
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:24,height:24,borderRadius:6,background:T.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#fff"}}>✦</div>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted}}>D_Duct AI</span>
                  {m.conf&&<div style={{display:"flex",alignItems:"center",gap:4,background:T.greenLight,border:`1px solid rgba(22,163,74,0.2)`,borderRadius:4,padding:"1px 8px"}}>
                    <div style={{width:4,height:4,borderRadius:"50%",background:T.green}}/>
                    <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.green}}>{Math.round(m.conf*100)}% confidence</span>
                  </div>}
                </div>
              )}
              <div style={{maxWidth:"72%",padding:"11px 14px",borderRadius:12,fontSize:13,lineHeight:1.65,fontFamily:"'DM Sans',sans-serif",fontWeight:300,
                borderBottomRightRadius:m.role==="user"?4:12,borderBottomLeftRadius:m.role==="ai"?4:12,
                background:m.role==="user"?T.grad:T.surface,
                border:m.role==="user"?"none":`1px solid ${T.border}`,
                color:m.role==="user"?"#fff":T.textPrimary,
                boxShadow:m.role==="ai"?T.shadow:"none"}}>
                {m.text}
              </div>
              {m.sources&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {m.sources.map(s=><span key={s} style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.blue,background:T.blueLight,border:`1px solid rgba(37,99,235,0.2)`,padding:"2px 8px",borderRadius:4}}>⊕ {s}</span>)}
              </div>}
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.textMuted}}>{m.time}</span>
            </div>
          ))}
          {typing&&<div style={{display:"flex",gap:6,alignItems:"center"}}>
            <div style={{width:24,height:24,borderRadius:6,background:T.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#fff"}}>✦</div>
            <div style={{display:"flex",gap:4,padding:"10px 14px",background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,boxShadow:T.shadow}}>
              {[0,200,400].map(d=><div key={d} style={{width:5,height:5,borderRadius:"50%",background:T.textMuted,animation:`typingBounce 1.2s ${d}ms infinite`}}/>)}
            </div>
          </div>}
          <div ref={endRef}/>
        </div>

        {/* Quick chips */}
        <div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}>
          {chips.map(c=><button key={c} onClick={()=>setInput(c)} style={{padding:"5px 13px",background:T.surface,border:`1px solid ${T.border}`,borderRadius:20,fontSize:11,fontFamily:"'DM Mono',monospace",color:T.textSecondary,cursor:"pointer",transition:"all 0.15s"}}>{c}</button>)}
        </div>

        {/* Input */}
        <div style={{marginTop:10,background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"12px 14px",boxShadow:T.shadow}}>
          <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
            placeholder="Ask about deductions, deadlines, tax strategies…"
            style={{width:"100%",background:"transparent",border:"none",outline:"none",color:T.textPrimary,fontSize:13,fontFamily:"'DM Sans',sans-serif",resize:"none",lineHeight:1.5,minHeight:44}} rows={2}/>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:8}}>
            <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted}}>⇪ Attach document</span>
            <button onClick={send} style={{padding:"8px 20px",background:T.grad,border:"none",borderRadius:8,color:"#fff",fontSize:12,fontFamily:"'DM Mono',monospace",cursor:"pointer",letterSpacing:"0.04em"}}>SEND ↵</button>
          </div>
        </div>
      </div>

      {/* Financial summary sidebar */}
      <div style={{width:240,marginLeft:20,display:"flex",flexDirection:"column",gap:10,overflowY:"auto"}}>
        <Card style={{padding:"16px"}}>
          <SecHead>Financial Summary</SecHead>
          {[
            {label:"Annual Income",v:"₹10,20,000",c:T.blue},
            {label:"Employment",v:"Salaried",c:T.textSecondary},
            {label:"Tax Regime",v:"New Regime",c:T.green},
            {label:"80C Used",v:"₹95,000 / ₹1.5L",c:T.amber},
            {label:"80D Used",v:"₹25,000 / ₹25K ✓",c:T.green},
            {label:"HRA",v:"₹84,000 ✓",c:T.green},
            {label:"NPS",v:"₹0 / ₹50,000",c:T.red},
          ].map(r=>(
            <div key={r.label} style={{display:"flex",flexDirection:"column",padding:"7px 0",borderBottom:`1px solid ${T.border}`}}>
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.textMuted,letterSpacing:"0.05em"}}>{r.label}</span>
              <span style={{fontSize:12,color:r.c,fontWeight:500,marginTop:2}}>{r.v}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
};

// PROFILE
const ProfilePage=({userId})=>{
  const [form,setForm]=useState({name:"",email:"",pan:"",income:"0",emp:"salaried",regime:"new",invest:"0",insur:"0",rent:"0",nps:"0"});
  useEffect(()=>{
    if(!userId) return;
    getProfile(userId).then(p=>{
      setForm(f=>({
        ...f,
        name:p.name,
        email:p.email,
        income:String(p.income),
        emp:p.employment_type,
        regime:p.tax_regime,
        invest:String(p.sec_80c_used),
        insur:String(p.sec_80d_used),
        rent:String(p.rent_paid),
        nps:String(p.nps_used),
      }));
    }).catch(()=>{});
  },[userId]);
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const sel={width:"100%",background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,padding:"10px 13px",fontSize:13,fontFamily:"'DM Sans',sans-serif",color:T.textPrimary,outline:"none"};
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{marginBottom:28}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Tax Profile</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>YOUR FINANCIAL PROFILE FOR ACCURATE ANALYSIS</div>
      </div>
      {/* Profile header card */}
      <Card style={{display:"flex",alignItems:"center",gap:20,marginBottom:16}}>
        <div style={{width:56,height:56,borderRadius:14,background:T.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:700,fontFamily:"'Syne',sans-serif",color:"#fff",flexShrink:0}}>AK</div>
        <div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:700,color:T.textPrimary}}>{form.name}</div>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:3}}>PAN: ABCDE****F · FY 2024–25</div>
        </div>
        <div style={{marginLeft:"auto",display:"flex",flexDirection:"column",alignItems:"flex-end",gap:8}}>
          <Badge label="Profile 82% complete" color="amber"/>
          <div style={{width:160}}><ProgBar value={82} max={100} color={T.amber} height={4}/></div>
        </div>
      </Card>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card>
          <SecHead>Personal Information</SecHead>
          <Input label="Full Name" value={form.name} onChange={e=>set("name",e.target.value)}/>
          <Input label="Email Address" type="email" value={form.email} onChange={e=>set("email",e.target.value)}/>
          <Input label="PAN Number" value={form.pan} onChange={e=>set("pan",e.target.value)} mono/>
          <div style={{marginBottom:16}}>
            <label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:10,fontWeight:600,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:6}}>City Type</label>
            <select style={sel}><option>Metro (Mumbai / Delhi / Bangalore)</option><option>Non-Metro</option></select>
          </div>
        </Card>
        <Card>
          <SecHead>Financial Details</SecHead>
          <Input label="Annual Gross Income (₹)" type="number" value={form.income} onChange={e=>set("income",e.target.value)}/>
          <div style={{marginBottom:16}}>
            <label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:10,fontWeight:600,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:6}}>Employment Type</label>
            <select style={sel} value={form.emp} onChange={e=>set("emp",e.target.value)}><option value="salaried">Salaried</option><option value="freelance">Freelance</option><option value="business">Business</option></select>
          </div>
          <div style={{marginBottom:16}}>
            <label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:10,fontWeight:600,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:6}}>Tax Regime</label>
            <select style={sel} value={form.regime} onChange={e=>set("regime",e.target.value)}><option value="new">New Regime (FY 2024–25)</option><option value="old">Old Regime</option></select>
          </div>
          <Input label="Dependents" type="number" defaultValue="1"/>
        </Card>
        <Card>
          <SecHead>Investments & Deductions</SecHead>
          <Input label="80C Investments (₹)" type="number" value={form.invest} onChange={e=>set("invest",e.target.value)}/>
          <div style={{marginBottom:12}}>
            <ProgBar value={parseInt(form.invest)||0} max={150000} color={T.blue}/>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginTop:4}}>₹{(parseInt(form.invest)/1000||0).toFixed(0)}K of ₹1,50,000 limit used</div>
          </div>
          <Input label="Health Insurance Premium (₹)" type="number" value={form.insur} onChange={e=>set("insur",e.target.value)}/>
          <Input label="Additional NPS 80CCD(₹)" type="number" value={form.nps} onChange={e=>set("nps",e.target.value)}/>
        </Card>
        <Card>
          <SecHead>Housing</SecHead>
          <Input label="Annual Rent Paid (₹)" type="number" value={form.rent} onChange={e=>set("rent",e.target.value)}/>
          <Input label="HRA Received (₹)" type="number" defaultValue="84000"/>
          <Input label="Basic Salary (₹)" type="number" defaultValue="420000"/>
          <div style={{background:T.greenLight,border:`1px solid rgba(22,163,74,0.2)`,borderRadius:8,padding:"10px 14px",fontFamily:"'DM Mono',monospace",fontSize:11,color:T.green}}>
            ✓ HRA Exemption: ₹84,000 (fully claimed)
          </div>
        </Card>
      </div>
      <div style={{marginTop:16,display:"flex",gap:10}}>
        <Btn size="lg">Save Profile</Btn>
        <Btn variant="outline" size="lg">Recalculate Tax</Btn>
      </div>
    </div>
  );
};

// DEDUCTIONS
const DeductionsPage=({userId})=>{
  const [expanded,setExpanded]=useState(null);
  const [cards,setCards]=useState(DEDUCTION_CARDS);
  useEffect(()=>{
    if(!userId) return;
    getDeductions(userId).then(res=>{
      if(res && Array.isArray(res.deductions)){
        setCards(res.deductions.map(d=>({
          code:d.code,
          title:d.title,
          desc:d.description,
          claimed:d.claimed,
          total:d.limit,
          saved:`₹${Math.round(d.tax_saved).toLocaleString("en-IN")}`,
          status:d.status,
          eligible:d.eligible,
          color:T.blue,
          items:[]
        })));
      }
    }).catch(()=>{});
  },[userId]);
  const total=cards.reduce((a,d)=>{
    const num=parseInt(String(d.saved).replace(/[₹,]/g,""))||0;
    return a+num;
  },0);
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:28}}>
        <div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Deductions</div>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>TAX SAVINGS OPPORTUNITIES IDENTIFIED</div>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginBottom:4}}>TOTAL SAVINGS POTENTIAL</div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,color:T.green,letterSpacing:"-0.03em"}}>₹{total.toLocaleString()}</div>
        </div>
      </div>
      {/* Summary row */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        {[{label:"DEDUCTIONS FOUND",v:"₹4,20,000",c:T.blue},{label:"TOTAL CLAIMED",v:"₹2,04,000",c:T.green},{label:"SAVINGS LEFT",v:"₹56,160",c:T.amber}].map(s=>(
          <Card key={s.label} style={{padding:"16px 18px",textAlign:"center"}}>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.07em",marginBottom:8}}>{s.label}</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:700,color:s.c}}>{s.v}</div>
          </Card>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        {cards.map(d=>(
          <div key={d.code} onClick={()=>setExpanded(expanded===d.code?null:d.code)}
            style={{background:T.surface,border:`1px solid ${expanded===d.code?d.color:T.border}`,borderRadius:14,padding:"18px 20px",cursor:"pointer",transition:"all 0.2s",opacity:d.eligible?1:0.65,boxShadow:expanded===d.code?`0 0 0 1px ${d.color}33, ${T.shadowMd}`:T.shadow}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
              <div>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:4}}>{d.code}</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:T.textPrimary}}>{d.title}</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:5,alignItems:"flex-end"}}>
                <Badge label={d.status} color={sColor(d.status)}/>
                {!d.eligible&&<Badge label="Ineligible" color="red"/>}
              </div>
            </div>
            <p style={{fontSize:12,color:T.textSecondary,lineHeight:1.6,marginBottom:12}}>{d.desc}</p>
            <ProgBar value={d.claimed} max={d.total} color={d.color}/>
            <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}>
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted}}>₹{(d.claimed/1000).toFixed(0)}K / ₹{(d.total/1000).toFixed(0)}K</span>
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.green,fontWeight:600}}>Save {d.saved}</span>
            </div>
            {expanded===d.code&&(
              <div style={{marginTop:14,paddingTop:14,borderTop:`1px solid ${T.border}`}}>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginBottom:8,letterSpacing:"0.06em"}}>ELIGIBLE ITEMS</div>
                {d.items.map(item=><div key={item} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                  <div style={{width:5,height:5,borderRadius:"50%",background:d.color,flexShrink:0}}/>
                  <span style={{fontSize:12,color:T.textSecondary}}>{item}</span>
                </div>)}
                {d.eligible&&d.status!=="Claimed"&&<Btn size="sm" style={{marginTop:10}} onClick={e=>{e.stopPropagation();}}>Claim Deduction →</Btn>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// COMPLIANCE
const CompliancePage=()=>{
  const checklist=[
    {item:"Form 16 collected from employer",done:true},
    {item:"Bank statements downloaded",done:true},
    {item:"80C investment proofs",done:true},
    {item:"80D premium receipts",done:false},
    {item:"HRA rent receipts verified",done:true},
    {item:"Form 26AS downloaded",done:false},
    {item:"AIS downloaded & reviewed",done:false},
    {item:"Capital gains statement",done:false},
  ];
  const done=checklist.filter(c=>c.done).length;
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{marginBottom:28}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Compliance</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>TAX FILING READINESS & DEADLINES</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        {[{label:"FILING READINESS",v:`${Math.round((done/checklist.length)*100)}%`,c:T.green},{label:"DOCS VERIFIED",v:`${done}/${checklist.length}`,c:T.blue},{label:"URGENT ITEMS",v:"2",c:T.red}].map(s=>(
          <Card key={s.label} style={{textAlign:"center",padding:"20px 16px"}}>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.07em",marginBottom:10}}>{s.label}</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:32,fontWeight:800,color:s.c}}>{s.v}</div>
          </Card>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card>
          <SecHead>Document Checklist</SecHead>
          <div style={{marginBottom:12}}><ProgBar value={done} max={checklist.length} color={T.green}/><div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginTop:6}}>{done} of {checklist.length} complete</div></div>
          {checklist.map((c,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:`1px solid ${T.border}`}}>
              <div style={{width:20,height:20,borderRadius:6,flexShrink:0,background:c.done?T.greenLight:T.bg,border:`1px solid ${c.done?"rgba(22,163,74,0.3)":T.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:T.green}}>
                {c.done?"✓":""}
              </div>
              <span style={{fontSize:12.5,color:c.done?T.textSecondary:T.textPrimary}}>{c.item}</span>
              {!c.done&&<span style={{marginLeft:"auto",fontSize:11,fontFamily:"'DM Mono',monospace",color:T.blue,cursor:"pointer"}}>Upload →</span>}
            </div>
          ))}
        </Card>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <Card>
            <SecHead>Tax Deadlines 2025</SecHead>
            {DEADLINES.map(d=>(
              <div key={d.label} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"10px 0",borderBottom:`1px solid ${T.border}`}}>
                <div style={{width:44,height:44,borderRadius:10,flexShrink:0,background:d.urgent?T.redLight:T.blueLight,border:`1px solid ${d.urgent?"rgba(220,38,38,0.2)":"rgba(37,99,235,0.15)"}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
                  <div style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:700,color:d.urgent?T.red:T.blue,lineHeight:1}}>{d.date.split(" ")[1].replace(",","")}</div>
                  <div style={{fontFamily:"'DM Mono',monospace",fontSize:8,color:T.textMuted}}>{d.date.split(" ")[0]}</div>
                </div>
                <div>
                  <div style={{fontSize:12.5,color:T.textPrimary,marginBottom:3}}>{d.label}</div>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted}}>{d.days} days</span>
                    {d.urgent&&<Badge label="Urgent" color="red"/>}
                  </div>
                </div>
              </div>
            ))}
          </Card>
          <Card>
            <SecHead>Compliance Status</SecHead>
            {[
              {label:"Advance Tax",status:"Review Needed",color:"amber"},
              {label:"TDS Reconciliation",status:"Pending",color:"blue"},
              {label:"ITR Filing",status:"Pending",color:"blue"},
              {label:"GST Filing",status:"Not Applicable",color:"gray"},
            ].map(s=>(
              <div key={s.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:`1px solid ${T.border}`}}>
                <span style={{fontSize:12.5,color:T.textSecondary}}>{s.label}</span>
                <Badge label={s.status} color={s.color}/>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
};

// DOCUMENTS
const DocumentsPage=()=>{
  const [drag,setDrag]=useState(false);const [filter,setFilter]=useState("All");
  const tags=["All","Income","Investment","Insurance","HRA","Receipts"];
  const filtered=filter==="All"?DOCS:DOCS.filter(d=>d.tag===filter);
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{marginBottom:28}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Documents</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>UPLOAD · MANAGE · TAG</div>
      </div>
      {/* Drop zone */}
      <div onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);}}
        style={{border:`2px dashed ${drag?T.blue:T.border}`,borderRadius:14,padding:"40px 24px",textAlign:"center",marginBottom:20,background:drag?T.blueLight:"transparent",transition:"all 0.2s",cursor:"pointer"}}>
        <div style={{fontSize:28,marginBottom:10}}>⇪</div>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:700,color:T.textPrimary,marginBottom:5}}>Drop files here or click to upload</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted}}>Form 16, AIS, Investment Proofs, Rent Receipts · PDF, ZIP, JPG · Max 10MB</div>
      </div>
      {/* Tags */}
      <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
        {tags.map(t=>(
          <button key={t} onClick={()=>setFilter(t)} style={{padding:"5px 16px",borderRadius:20,cursor:"pointer",fontSize:11,fontFamily:"'DM Mono',monospace",transition:"all 0.15s",background:filter===t?T.blue:T.surface,border:`1px solid ${filter===t?T.blue:T.border}`,color:filter===t?"#fff":T.textSecondary}}>
            {t}
          </button>
        ))}
      </div>
      <Card hover={false}>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr 1fr",borderBottom:`1px solid ${T.border}`,paddingBottom:10,marginBottom:4}}>
          {["Document","Tag","Size","Uploaded","Status"].map(h=>(
            <div key={h} style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.07em",textTransform:"uppercase"}}>{h}</div>
          ))}
        </div>
        {filtered.map(doc=>(
          <div key={doc.name} style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr 1fr",padding:"12px 0",borderBottom:`1px solid ${T.border}`,alignItems:"center"}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:34,height:34,borderRadius:8,background:T.blueLight,border:`1px solid rgba(37,99,235,0.15)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,flexShrink:0}}>
                {doc.type==="pdf"?"📄":"📦"}
              </div>
              <span style={{fontSize:12.5,color:T.textPrimary}}>{doc.name}</span>
            </div>
            <div><Badge label={doc.tag} color="purple"/></div>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted}}>{doc.size}</div>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted}}>{doc.date}</div>
            <div><Badge label={doc.status} color={sColor(doc.status)}/></div>
          </div>
        ))}
      </Card>
    </div>
  );
};

// SETTINGS
const SettingsPage=()=>{
  const [notif,setNotif]=useState(true);const [ai,setAi]=useState(true);const [mfa,setMfa]=useState(false);
  const Toggle=({v,onChange})=>(
    <div onClick={()=>onChange(!v)} style={{width:42,height:24,borderRadius:12,cursor:"pointer",transition:"background 0.2s",background:v?T.blue:T.bgAlt,position:"relative",border:`1px solid ${v?T.blue:T.border}`}}>
      <div style={{position:"absolute",top:3,left:v?20:3,width:16,height:16,borderRadius:"50%",background:"#fff",transition:"left 0.2s",boxShadow:"0 1px 3px rgba(0,0,0,0.2)"}}/>
    </div>
  );
  const Row=({label,desc,children})=>(
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 0",borderBottom:`1px solid ${T.border}`}}>
      <div><div style={{fontSize:13,color:T.textPrimary,marginBottom:2}}>{label}</div>{desc&&<div style={{fontSize:11,color:T.textMuted,fontFamily:"'DM Mono',monospace"}}>{desc}</div>}</div>
      {children}
    </div>
  );
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{marginBottom:28}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Settings</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>PREFERENCES & ACCOUNT</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <div>
          <Card style={{marginBottom:14}}>
            <SecHead>Notifications</SecHead>
            <Row label="Deadline Alerts" desc="Reminders before tax deadlines"><Toggle v={notif} onChange={setNotif}/></Row>
            <Row label="AI Suggestions" desc="Proactive optimization tips"><Toggle v={ai} onChange={setAi}/></Row>
            <Row label="Document Reminders" desc="Alerts for missing documents"><Toggle v={true} onChange={()=>{}}/></Row>
            <Row label="Budget Day Alerts" desc="Personal tax impact on Budget day"><Toggle v={true} onChange={()=>{}}/></Row>
          </Card>
          <Card>
            <SecHead>Appearance</SecHead>
            <Row label="Light Mode" desc="Currently active"><Toggle v={true} onChange={()=>{}}/></Row>
            <Row label="Compact View" desc="Reduce spacing in workspace"><Toggle v={false} onChange={()=>{}}/></Row>
          </Card>
        </div>
        <div>
          <Card style={{marginBottom:14}}>
            <SecHead>Account</SecHead>
            <Row label="Email" desc="aditya@email.com"><Btn variant="outline" size="sm">Change</Btn></Row>
            <Row label="Password"><Btn variant="outline" size="sm">Update</Btn></Row>
            <Row label="Two-Factor Auth" desc="Required for document uploads"><Toggle v={mfa} onChange={setMfa}/></Row>
            <Row label="Tax Regime Default" desc="New Regime (FY 2024–25)"><Btn variant="outline" size="sm">Change</Btn></Row>
          </Card>
          <Card>
            <SecHead>Data & Privacy</SecHead>
            <Row label="Export Tax Data" desc="Download all data as JSON"><Btn variant="outline" size="sm">Export</Btn></Row>
            <Row label="Audit Log" desc="View all data access events"><Btn variant="outline" size="sm">View</Btn></Row>
            <Row label="Delete Account" desc="Permanently remove all data"><Btn variant="danger" size="sm">Delete</Btn></Row>
          </Card>
          <Btn variant="ghost" full style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:9,color:T.red,padding:"12px"}}>⎋ Sign Out</Btn>
        </div>
      </div>
    </div>
  );
};

// CALENDAR
const CalendarPage=()=>{
  const events=[
    {day:15,month:"Mar",label:"Advance Tax Q4",amount:"₹12,500",urgent:true},
    {day:15,month:"Jun",label:"Form 16 Deadline",amount:"—",urgent:false},
    {day:15,month:"Jun",label:"Advance Tax Q1",amount:"₹18,000",urgent:false},
    {day:31,month:"Jul",label:"ITR Filing Deadline",amount:"—",urgent:false},
    {day:15,month:"Sep",label:"Advance Tax Q2",amount:"₹18,000",urgent:false},
    {day:15,month:"Dec",label:"Advance Tax Q3",amount:"₹18,000",urgent:false},
    {day:15,month:"Jan",label:"Investment Proofs to Employer",amount:"—",urgent:false},
    {day:15,month:"Mar",label:"Advance Tax Q4 (next FY)",amount:"₹18,000",urgent:false},
  ];
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{marginBottom:28}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Tax Calendar</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>FY 2025–26 PERSONALIZED DEADLINES</div>
      </div>
      {/* Urgent alert */}
      <div style={{background:T.redLight,border:`1px solid rgba(220,38,38,0.2)`,borderRadius:12,padding:"14px 18px",marginBottom:20,display:"flex",alignItems:"center",gap:12}}>
        <div style={{width:8,height:8,borderRadius:"50%",background:T.red,animation:"pulse 2s infinite",flexShrink:0}}/>
        <div style={{flex:1}}>
          <span style={{fontSize:13,fontWeight:600,color:T.red}}>Advance Tax Q4 due in 6 days</span>
          <span style={{fontSize:12,color:T.textSecondary,marginLeft:8}}>₹12,500 due by March 15, 2025. Late payment attracts 1% interest per month under Section 234C.</span>
        </div>
        <Btn size="sm">Pay Now</Btn>
      </div>

      {/* Timeline */}
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {["Mar 2025","Jun 2025","Jul 2025","Sep 2025","Dec 2025","Jan 2026","Mar 2026"].map((month,mi)=>{
          const monthEvents=events.filter(e=>e.month===month.split(" ")[0]&&(mi===0||(mi>0&&e.month!=="Mar"||mi===6)));
          if(!monthEvents.length)return null;
          return(
            <div key={month}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.1em",marginBottom:8,marginTop:mi>0?16:0}}>{month.toUpperCase()}</div>
              {monthEvents.map((ev,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",gap:16,padding:"14px 18px",background:T.surface,border:`1px solid ${ev.urgent?T.red:T.border}`,borderRadius:12,marginBottom:8,boxShadow:ev.urgent?`0 0 0 1px rgba(220,38,38,0.1),${T.shadow}`:T.shadow}}>
                  <div style={{width:52,height:52,borderRadius:12,background:ev.urgent?T.redLight:T.blueLight,border:`1px solid ${ev.urgent?"rgba(220,38,38,0.2)":"rgba(37,99,235,0.15)"}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <div style={{fontFamily:"'Syne',sans-serif",fontSize:18,fontWeight:800,color:ev.urgent?T.red:T.blue,lineHeight:1}}>{ev.day}</div>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.textMuted}}>{ev.month.toUpperCase()}</div>
                  </div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:600,color:T.textPrimary,marginBottom:3}}>{ev.label}</div>
                    {ev.amount!=="—"&&<div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.blue}}>Amount: {ev.amount}</div>}
                  </div>
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    {ev.urgent&&<Badge label="Urgent" color="red"/>}
                    <Btn variant="outline" size="sm">Set Reminder</Btn>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// SCENARIOS
const ScenariosPage=()=>{
  const [active,setActive]=useState(null);const [val,setVal]=useState(1200000);
  const templates=[
    {id:"job",icon:"💼",label:"Job Switch",desc:"Change your salary and see tax impact"},
    {id:"property",icon:"🏠",label:"Sell Property",desc:"Capital gains tax calculation"},
    {id:"freelance",icon:"💻",label:"Start Freelancing",desc:"44ADA + advance tax obligations"},
    {id:"nps",icon:"🏦",label:"Invest in NPS",desc:"80CCD benefit calculation"},
    {id:"marriage",icon:"💍",label:"Marriage",desc:"Dependent spouse tax impact"},
    {id:"child",icon:"👶",label:"First Child",desc:"Tuition + medical deductions"},
  ];
  const baseTax=88400;const newTax=Math.round((val/1020000)*88400*(1+(val-1020000)/5000000));const diff=newTax-baseTax;
  return(
    <div style={{animation:"fadeUp 0.3s ease"}}>
      <div style={{marginBottom:28}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.textPrimary,letterSpacing:"-0.03em"}}>Scenario Planner</div>
        <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textMuted,marginTop:4}}>MODEL TAX IMPACT BEFORE YOU COMMIT</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:24}}>
        {templates.map(t=>(
          <div key={t.id} onClick={()=>setActive(t.id)} style={{background:active===t.id?T.blueLight:T.surface,border:`1px solid ${active===t.id?T.blue:T.border}`,borderRadius:12,padding:"16px",cursor:"pointer",transition:"all 0.15s",boxShadow:T.shadow}}>
            <div style={{fontSize:24,marginBottom:8}}>{t.icon}</div>
            <div style={{fontSize:13,fontWeight:600,color:active===t.id?T.blue:T.textPrimary,marginBottom:4}}>{t.label}</div>
            <div style={{fontSize:11,color:T.textSecondary}}>{t.desc}</div>
          </div>
        ))}
      </div>
      {active&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
          <Card>
            <SecHead>What If: Job Switch</SecHead>
            <div style={{marginBottom:20}}>
              <label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8}}>New Annual Income</label>
              <input type="range" min={300000} max={5000000} step={50000} value={val} onChange={e=>setVal(parseInt(e.target.value))} style={{width:"100%",accentColor:T.blue}}/>
              <div style={{display:"flex",justifyContent:"space-between",fontFamily:"'DM Mono',monospace",fontSize:11,color:T.blue,marginTop:6}}>
                <span>₹3L</span><span style={{fontWeight:600}}>₹{(val/100000).toFixed(1)}L</span><span>₹50L+</span>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div style={{background:T.bg,borderRadius:10,padding:"14px"}}>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginBottom:6}}>CURRENT TAX</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:700,color:T.textPrimary}}>₹88,400</div>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginTop:3}}>On ₹10.2L</div>
              </div>
              <div style={{background:diff>0?T.amberLight:T.greenLight,border:`1px solid ${diff>0?"rgba(217,119,6,0.2)":"rgba(22,163,74,0.2)"}`,borderRadius:10,padding:"14px"}}>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginBottom:6}}>NEW TAX</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:700,color:diff>0?T.amber:T.green}}>₹{newTax.toLocaleString()}</div>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:diff>0?T.amber:T.green,marginTop:3}}>{diff>0?`+₹${diff.toLocaleString()} more`:`-₹${Math.abs(diff).toLocaleString()} less`}</div>
              </div>
            </div>
          </Card>
          <Card>
            <SecHead>Impact Analysis</SecHead>
            <div style={{marginBottom:16}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textSecondary}}>Tax change</span>
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:diff>0?T.red:T.green}}>{diff>0?"+":""}{diff.toLocaleString()}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textSecondary}}>New effective rate</span>
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textPrimary}}>{((newTax/val)*100).toFixed(1)}%</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.textSecondary}}>Regime recommendation</span>
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:T.blue}}>New Regime</span>
              </div>
            </div>
            <div style={{background:T.bg,borderRadius:10,padding:"14px"}}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:T.textMuted,marginBottom:8}}>AI INSIGHT</div>
              <div style={{fontSize:12,color:T.textSecondary,lineHeight:1.6}}>
                {diff>0?"With higher income, ensure your 80C investments are maxed at ₹1.5L and consider NPS to add ₹50K more. This could save you an additional ₹15,600.":"Lower income means you may qualify for Section 87A rebate if taxable income stays under ₹7L. Check your advance tax obligations for Q1."}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════
// RIGHT CHAT PANEL
// ═══════════════════════════════════════
const RightChat=({open,setOpen})=>{
  const [msgs,setMsgs]=useState(INIT_MSGS.slice(0,2));const [input,setInput]=useState("");const [typing,setTyping]=useState(false);const endRef=useRef(null);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"})},[msgs,typing]);
  const send=()=>{
    const text=input.trim();if(!text)return;
    setMsgs(m=>[...m,{id:Date.now(),role:"user",text,time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}]);
    setInput("");setTyping(true);
    setTimeout(()=>{setTyping(false);setMsgs(m=>[...m,{id:Date.now()+1,role:"ai",time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),text:"I've analyzed your query using D_Duct's RAG engine. Based on your profile and current ITR guidelines, here's what I found. Would you like a detailed breakdown?",conf:0.88,sources:["CBDT Circular 2024"]}]);},1800);
  };
  return(
    <>
      {/* Toggle tab */}
      <div style={{position:"fixed",right:open?380:0,top:"50%",transform:"translateY(-50%)",transition:"right 0.35s cubic-bezier(0.4,0,0.2,1)",zIndex:50}}>
        <div onClick={()=>setOpen(!open)} style={{width:24,height:68,background:T.surface,border:`1px solid ${T.border}`,borderRight:"none",borderRadius:"8px 0 0 8px",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,cursor:"pointer",boxShadow:"-2px 0 8px rgba(0,0,0,0.06)",transition:"background 0.15s"}}
          onMouseEnter={e=>e.currentTarget.style.background=T.blueLight}
          onMouseLeave={e=>e.currentTarget.style.background=T.surface}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={T.textMuted} strokeWidth="2" strokeLinecap="round">
            {open?<polyline points="9 18 15 12 9 6"/>:<polyline points="15 18 9 12 15 6"/>}
          </svg>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>
      </div>

      {/* Panel */}
      <div style={{position:"fixed",right:open?0:-380,top:0,bottom:0,width:380,background:T.surface,borderLeft:`1px solid ${T.border}`,display:"flex",flexDirection:"column",zIndex:40,transition:"right 0.35s cubic-bezier(0.4,0,0.2,1)",boxShadow:open?"-4px 0 24px rgba(0,0,0,0.08)":"none"}}>
        {/* Header */}
        <div style={{padding:"15px 16px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:30,height:30,borderRadius:8,background:T.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"#fff"}}>✦</div>
            <div>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:T.textPrimary}}>AI Tax Copilot</div>
              <div style={{display:"flex",alignItems:"center",gap:4,fontFamily:"'DM Mono',monospace",fontSize:9,color:T.green}}>
                <div style={{width:5,height:5,borderRadius:"50%",background:T.green}}/>
                ONLINE · RAG ENGINE
              </div>
            </div>
          </div>
          <div style={{display:"flex",gap:6}}>
            {["↺","⬡"].map(icon=>(
              <div key={icon} style={{width:28,height:28,borderRadius:7,background:T.bg,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:11,color:T.textMuted}}>{icon}</div>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div style={{flex:1,overflowY:"auto",padding:14,display:"flex",flexDirection:"column",gap:12}}>
          {msgs.map(m=>(
            <div key={m.id} style={{display:"flex",flexDirection:"column",alignItems:m.role==="user"?"flex-end":"flex-start",gap:4}}>
              {m.role==="ai"&&m.conf&&(
                <div style={{display:"flex",alignItems:"center",gap:4,background:T.greenLight,border:`1px solid rgba(22,163,74,0.15)`,borderRadius:4,padding:"1px 6px",width:"fit-content"}}>
                  <div style={{width:3,height:3,borderRadius:"50%",background:T.green}}/>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:8,color:T.green}}>{Math.round(m.conf*100)}% confidence</span>
                </div>
              )}
              <div style={{maxWidth:"85%",padding:"9px 12px",borderRadius:11,fontSize:12,lineHeight:1.6,
                borderBottomRightRadius:m.role==="user"?3:11,borderBottomLeftRadius:m.role==="ai"?3:11,
                background:m.role==="user"?T.grad:T.bg,
                border:m.role==="ai"?`1px solid ${T.border}`:"none",
                color:m.role==="user"?"#fff":T.textPrimary,
                boxShadow:m.role==="ai"?T.shadow:"none",
                fontFamily:"'DM Sans',sans-serif",fontWeight:300}}>
                {m.text}
              </div>
              {m.sources&&<div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                {m.sources.map(s=><span key={s} style={{fontFamily:"'DM Mono',monospace",fontSize:8,color:T.blue,background:T.blueLight,border:`1px solid rgba(37,99,235,0.15)`,padding:"1px 6px",borderRadius:3}}>⊕ {s}</span>)}
              </div>}
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:8,color:T.textMuted}}>{m.time}</span>
            </div>
          ))}
          {typing&&<div style={{display:"flex",gap:4,padding:"10px 12px",background:T.bg,border:`1px solid ${T.border}`,borderRadius:"11px 11px 11px 3px",width:"fit-content"}}>
            {[0,200,400].map(d=><div key={d} style={{width:4,height:4,borderRadius:"50%",background:T.textMuted,animation:`typingBounce 1.2s ${d}ms infinite`}}/>)}
          </div>}
          <div ref={endRef}/>
        </div>

        {/* Input */}
        <div style={{padding:12,borderTop:`1px solid ${T.border}`,flexShrink:0}}>
          <div style={{background:T.bg,border:`1px solid ${T.border}`,borderRadius:10,padding:"9px 12px"}}>
            <textarea value={input} onChange={e=>setInput(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
              placeholder="Ask about deductions, deadlines…"
              style={{width:"100%",background:"transparent",border:"none",outline:"none",color:T.textPrimary,fontSize:12,fontFamily:"'DM Sans',sans-serif",fontWeight:300,resize:"none",lineHeight:1.5,minHeight:36}} rows={2}/>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:6}}>
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.textMuted}}>⇪ Attach</span>
              <button onClick={send} style={{width:28,height:28,borderRadius:7,background:T.grad,border:"none",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              </button>
            </div>
          </div>
          <div style={{textAlign:"center",fontFamily:"'DM Mono',monospace",fontSize:8,color:T.textMuted,marginTop:7,letterSpacing:"0.04em"}}>↵ SEND · SHIFT+↵ NEW LINE</div>
        </div>
      </div>
    </>
  );
};

// ═══════════════════════════════════════
// ROOT APP SHELL
// ═══════════════════════════════════════
const NAV=[
  {id:"dashboard",icon:"▦",label:"Dashboard"},
  {id:"chat",icon:"✦",label:"Chat"},
  {id:"profile",icon:"◉",label:"Profile"},
  {id:"deductions",icon:"⊛",label:"Deductions"},
  {id:"compliance",icon:"◈",label:"Compliance"},
  {id:"documents",icon:"⊟",label:"Documents"},
  {id:"calendar",icon:"◷",label:"Calendar"},
  {id:"scenarios",icon:"⚡",label:"Scenarios"},
  {id:"settings",icon:"◎",label:"Settings"},
];

export default function DDuct(){
  const [screen,setScreen]=useState("login");// login|signup|app
  const [page,setPage]=useState("dashboard");
  const [chatOpen,setChatOpen]=useState(true);
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false);
  const [userId,setUserId]=useState(null);

  const handleLogin=async (email,pw)=>{
    try{
      const res=await apiLogin(email,pw);
      setUserId(res.user_id);
      setScreen("app");
    }catch(e){
      // minimal error handling for now
      alert("Login failed");
    }
  };

  if(screen==="login") return <LoginPage onLogin={handleLogin} goSignup={()=>setScreen("signup")}/>;
  if(screen==="signup") return <SignupPage onSignup={()=>setScreen("app")} goLogin={()=>setScreen("login")}/>;

  const renderPage=()=>{
    switch(page){
      case "dashboard":   return <DashboardPage nav={setPage} userId={userId}/>;
      case "chat":        return <ChatPage userId={userId}/>;
      case "profile":     return <ProfilePage userId={userId}/>;
      case "deductions":  return <DeductionsPage userId={userId}/>;
      case "compliance":  return <CompliancePage/>;
      case "documents":   return <DocumentsPage/>;
      case "calendar":    return <CalendarPage/>;
      case "scenarios":   return <ScenariosPage/>;
      case "settings":    return <SettingsPage/>;
      default:            return <DashboardPage nav={setPage}/>;
    }
  };

  return(
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        body{background:${T.bg};overflow:hidden;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-thumb{background:${T.border};border-radius:2px;}
        select option{background:#fff;color:${T.textPrimary};}
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}
        @keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.4;}}
        @keyframes typingBounce{0%,60%,100%{transform:translateY(0);opacity:0.4;}30%{transform:translateY(-5px);opacity:1;}}
      `}</style>

      <div style={{display:"flex",height:"100vh",width:"100vw",background:T.bg,overflow:"hidden",fontFamily:"'DM Sans',sans-serif"}}>

        {/* ── LEFT SIDEBAR ── */}
        <aside style={{width:sidebarCollapsed?60:204,transition:"width 0.3s cubic-bezier(0.4,0,0.2,1)",background:T.surface,borderRight:`1px solid ${T.border}`,display:"flex",flexDirection:"column",zIndex:10,flexShrink:0,overflow:"hidden",boxShadow:"1px 0 0 rgba(0,0,0,0.04)"}}>
          {/* Logo */}
          <div onClick={()=>setSidebarCollapsed(!sidebarCollapsed)} style={{padding:"18px 14px 14px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:10,cursor:"pointer",transition:"background 0.15s"}}
            onMouseEnter={e=>e.currentTarget.style.background=T.bg}
            onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <div style={{width:30,height:30,background:T.grad,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontFamily:"'DM Mono',monospace",color:"#fff",fontWeight:600,flexShrink:0,boxShadow:"0 2px 8px rgba(37,99,235,0.3)"}}>D_</div>
            <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:16,color:T.textPrimary,letterSpacing:"-0.02em",whiteSpace:"nowrap",opacity:sidebarCollapsed?0:1,transition:"opacity 0.2s"}}>
              D<span style={{color:T.blue}}>_</span>Duct
            </span>
          </div>

          {/* Nav */}
          <nav style={{flex:1,padding:"10px 7px",display:"flex",flexDirection:"column",gap:2,overflowY:"auto"}}>
            {NAV.map(item=>(
              <div key={item.id} onClick={()=>setPage(item.id)} title={sidebarCollapsed?item.label:""}
                style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:9,cursor:"pointer",transition:"all 0.15s",whiteSpace:"nowrap",
                  background:page===item.id?T.blueLight:"transparent",
                  border:`1px solid ${page===item.id?"rgba(37,99,235,0.2)":"transparent"}`}}
                onMouseEnter={e=>{if(page!==item.id)e.currentTarget.style.background=T.bg;}}
                onMouseLeave={e=>{if(page!==item.id)e.currentTarget.style.background="transparent";}}>
                <span style={{fontSize:13,width:20,textAlign:"center",flexShrink:0,color:page===item.id?T.blue:T.textMuted}}>{item.icon}</span>
                <span style={{fontSize:12.5,fontWeight:page===item.id?500:400,color:page===item.id?T.blue:T.textSecondary,opacity:sidebarCollapsed?0:1,transition:"opacity 0.2s"}}>{item.label}</span>
              </div>
            ))}
          </nav>

          {/* User */}
          <div style={{padding:"10px 7px",borderTop:`1px solid ${T.border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:9,padding:"8px 10px",borderRadius:9,cursor:"pointer",transition:"background 0.15s"}}
              onMouseEnter={e=>e.currentTarget.style.background=T.bg}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <div style={{width:28,height:28,borderRadius:7,background:T.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontFamily:"'DM Mono',monospace",color:"#fff",flexShrink:0,fontWeight:600}}>AK</div>
              <div style={{opacity:sidebarCollapsed?0:1,transition:"opacity 0.2s",whiteSpace:"nowrap"}}>
                <div style={{fontSize:12,fontWeight:500,color:T.textPrimary}}>Aditya Kumar</div>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:T.green}}>Score: 71 · Good</div>
              </div>
            </div>
            <div onClick={()=>setScreen("login")} style={{display:"flex",alignItems:"center",gap:9,padding:"7px 10px",borderRadius:9,cursor:"pointer",marginTop:2,transition:"background 0.15s"}}
              onMouseEnter={e=>e.currentTarget.style.background=T.redLight}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <span style={{fontSize:13,width:20,textAlign:"center",color:T.red}}>⎋</span>
              <span style={{fontSize:12,color:T.red,opacity:sidebarCollapsed?0:1,transition:"opacity 0.2s"}}>Sign Out</span>
            </div>
          </div>
        </aside>

        {/* ── MAIN WORKSPACE ── */}
        <main style={{flex:1,overflowY:"auto",padding:"28px 28px",paddingRight:chatOpen?"calc(28px + 380px)":28,transition:"padding-right 0.35s cubic-bezier(0.4,0,0.2,1)",zIndex:1,minWidth:0}}>
          {renderPage()}
        </main>

        {/* ── RIGHT CHAT PANEL ── */}
        <RightChat open={chatOpen} setOpen={setChatOpen}/>
      </div>
    </>
  );
}
