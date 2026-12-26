"use client";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Search, ShieldCheck, ExternalLink, Activity, Copy, Check } from "lucide-react";

type Report = {
  mint: string; observedAt: string; slot: number;
  token: { decimals: number; supplyRaw: string; initialized: boolean; ownerProgram: string };
  authorities: { mintAuthority: string|null; freezeAuthority: string|null; mintAuthorityRevoked: boolean; freezeAuthorityRevoked: boolean };
  largestHolders: { tokenAccount: string; owner: string|null; amount: string }[];
  marketPairs: { dex: string; url: string; pairAddress?: string; priceUsd: string|null; liquidityUsd: number|null; volume24h: number|null; priceChange24h: number|null }[];
  risk: { score: number; level: string; flags: {level:string;title:string;detail:string}[] };
};
const short = (s:string) => `${s.slice(0,5)}…${s.slice(-5)}`;
const usd = (n:number|null) => n == null ? "—" : new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(n);
const amount = (raw:string, decimals:number) => { try { return (Number(BigInt(raw))/10**decimals).toLocaleString("en-US",{maximumFractionDigits:4}); } catch { return "Unavailable"; } };

export default function Home() {
  const [mint,setMint] = useState("");
  const [report,setReport] = useState<Report|null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [copied,setCopied] = useState(false);
  async function scan(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError(""); setReport(null);
    try {
      const res = await fetch("/api/scan",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({mint:mint.trim()})});
      const data = await res.json();
      if(!res.ok) throw new Error(data.error || "Scan failed. Please try again.");
      setReport(data);
    } catch(err) { setError(err instanceof Error ? err.message : "Unable to scan token right now."); }
    finally { setLoading(false); }
  }
  async function copyMint(){ if(!report) return; await navigator.clipboard.writeText(report.mint); setCopied(true); setTimeout(()=>setCopied(false),1400); }
  return <main className="site-shell"><div className="paper">
    <nav className="topbar"><a className="brand" href="#top" aria-label="NEXUS Scout home"><span className="brand-mark"><Image src="/pickle-mascot.png" alt="" width={35} height={70} priority /></span><span><strong>NEXUS <i>SCOUT</i></strong><small>SOLANA TOKEN SCANNER</small></span></a><a className="nav-cta" href="#scanner">Open scanner <ArrowUpRight size={15}/></a></nav>
    <section id="top" className="hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot"/> INDEPENDENT SOLANA RESEARCH</div><h1>Look closer.<br/><span>Know the token.</span></h1><p className="hero-intro">A straightforward way to check a Solana token. Scan its authorities, largest token accounts and available DEX markets — all in one clear report.</p><div className="hero-buttons"><a className="primary-btn" href="#scanner">Scan a token <ArrowUpRight size={17}/></a></div><div className="trust-line"><span><ShieldCheck size={16}/> Read-only checks</span><span><Activity size={16}/> On-chain data</span></div></div>
      <div className="mascot-stage"><div className="mascot-topline"><span>YOUR ON-CHAIN SIDEKICK</span><span>✳ NXS / 01</span></div><div className="mascot-art"><Image src="/pickle-mascot.png" alt="NEXUS Scout pickle mascot" width={205} height={438} priority /></div><div className="mascot-caption"><strong>Stay curious.</strong><span>Trust the data, not the hype.</span></div></div></section>
    <section className="ticker-strip"><span><i>01</i> MINT AUTHORITY</span><b>✳</b><span><i>02</i> HOLDER SNAPSHOT</span><b>✳</b><span><i>03</i> DEX MARKETS</span><b>✳</b><span><i>04</i> RISK NOTES</span></section>
    <section id="scanner" className="scanner-section"><div className="section-heading"><div><div className="kicker">THE SCOUT DESK / TOKEN SCANNER</div><h2>What are we looking at?</h2><p>Paste a Solana token mint address. We’ll check the on-chain details and available market data.</p></div><div className="round-stamp">NO WALLET<br/><b>CONNECTION</b><span>✳</span></div></div>
      <form onSubmit={scan} className="scan-form"><div className="input-wrap"><Search size={19}/><input value={mint} onChange={e=>setMint(e.target.value)} placeholder="Paste a Solana token mint address…" aria-label="Token mint address" autoComplete="off" spellCheck={false}/></div><button disabled={loading || !mint.trim()}>{loading ? <><span className="spinner"/> Scanning…</> : <>Scan token <ArrowUpRight size={17}/></>}</button></form><div className="form-foot"><span>◎ Solana mainnet</span><span>Read-only · No private keys · No wallet connection</span></div>
      {error && <div className="error-note" role="alert">{error}</div>}
      {report && <div className="report" aria-live="polite"><div className="report-head"><div><div className="kicker">TOKEN SCAN REPORT</div><strong>{short(report.mint)}</strong><small>Scanned {new Date(report.observedAt).toLocaleString()} · Slot {report.slot}</small><button className="copy-button" type="button" onClick={copyMint}>{copied?<Check size={13}/>:<Copy size={13}/>} {copied?"Copied":"Copy mint"}</button></div><div className={`risk-pill risk-${report.risk.level}`}>{report.risk.level.toUpperCase()} RISK SIGNAL · {report.risk.score}/100</div></div>
        <div className="report-stats"><Mini label="Token decimals" value={String(report.token.decimals)}/><Mini label="Mint authority" value={report.authorities.mintAuthorityRevoked?"Revoked":"Active"}/><Mini label="Freeze authority" value={report.authorities.freezeAuthorityRevoked?"Revoked":"Active"}/></div>
        <div className="report-box"><h3>Risk observations</h3>{report.risk.flags.map((f,i)=><div className="flag" key={i}><b>{f.title}</b><p>{f.detail}</p></div>)}</div>
        <div className="report-box"><h3>Token details</h3><div className="detail-grid"><Mini label="Total supply" value={amount(report.token.supplyRaw,report.token.decimals)}/><Mini label="Initialized" value={report.token.initialized?"Yes":"No"}/><Mini label="Token program" value={report.token.ownerProgram.includes("Tokenz")?"Token-2022":"SPL Token"}/></div></div>
        <div className="report-box"><h3>Largest token accounts</h3><p className="fine-print">These are token accounts, not necessarily unique beneficial owners. Amounts are based on RPC account data.</p><div className="table-scroll"><table><thead><tr><th>#</th><th>Token account</th><th>Owner</th><th>Amount</th></tr></thead><tbody>{report.largestHolders.map((h,i)=><tr key={h.tokenAccount}><td>{i+1}</td><td>{short(h.tokenAccount)}</td><td>{h.owner?short(h.owner):"Unavailable"}</td><td>{Number(h.amount).toLocaleString()}</td></tr>)}</tbody></table></div></div>
        <div className="report-box"><h3>DEX markets</h3>{report.marketPairs.length===0?<p>No indexed Solana DEX markets were returned. This does not by itself mean the token is malicious.</p>:report.marketPairs.map((p,i)=><a className="market-row" key={i} href={p.url} target="_blank" rel="noreferrer"><span><b>{p.dex}</b><small>{p.baseSymbol || "Token"} / {p.quoteSymbol || "—"}</small></span><span><b>{p.priceUsd?`$${p.priceUsd}`:"Price —"}</b><small>Liquidity {usd(p.liquidityUsd)} · 24h volume {usd(p.volume24h)}</small></span><ExternalLink size={15}/></a>)}</div>
        <p className="fine-print">NEXUS Scout provides screening information, not an audit or investment advice. Risk signals are simple rules based on available data, not a probability of fraud or loss. Market data can be delayed or incomplete.</p>
      </div>}
    </section>
    <section className="how-section"><div className="section-heading"><div><div className="kicker">WHAT THE SCAN CHECKS</div><h2>Useful details. No noise.</h2><p>We keep the report focused on the information that can be read from the chain and market index.</p></div></div><div className="steps"><article><span className="step-no">01</span><div className="step-icon lime"><ShieldCheck size={23}/></div><h3>Token authorities</h3><p>See whether the mint or freeze authority is still active.</p><small>MINT SETTINGS</small></article><article><span className="step-no">02</span><div className="step-icon peach"><Search size={23}/></div><h3>Largest accounts</h3><p>Review the largest token accounts and any owner details available.</p><small>HOLDER SNAPSHOT</small></article><article><span className="step-no">03</span><div className="step-icon blue"><Activity size={23}/></div><h3>Market activity</h3><p>See indexed DEX pairs, price, liquidity and recent volume where available.</p><small>MARKET CONTEXT</small></article></div></section>
    <footer className="footer"><a className="brand footer-brand" href="#top"><span className="brand-mark"><Image src="/pickle-mascot.png" alt="" width={28} height={56}/></span><span><strong>NEXUS <i>SCOUT</i></strong><small>STAY CURIOUS OUT THERE.</small></span></a><span>© {new Date().getFullYear()} NEXUS Scout · Independent Solana token research.</span><div><a href="/api/health">API status</a><a href="https://solana.com" target="_blank" rel="noreferrer">Built for Solana ↗</a></div></footer>
  </div></main>;
}
function Mini({label,value}:{label:string;value:string}){return <div className="mini-stat"><small>{label}</small><b>{value}</b></div>}
