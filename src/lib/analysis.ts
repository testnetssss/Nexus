type Mint = Awaited<ReturnType<typeof import("./solana").getMintData>>;
export function scoreToken(mint: Mint, holders: { owner: string | null; amount: string }[], pairs: any[]) {
  const flags: { level: "high"|"medium"|"info"; code: string; title: string; detail: string }[] = [];
  if (mint.mintAuthority) flags.push({ level: "high", code: "MINT_AUTHORITY_ACTIVE", title: "Mint authority is active", detail: "The mint authority has not been revoked. Additional token supply may be created by its authority." });
  else flags.push({ level: "info", code: "MINT_AUTHORITY_REVOKED", title: "Mint authority is revoked", detail: "The mint authority is absent in the mint account." });
  if (mint.freezeAuthority) flags.push({ level: "high", code: "FREEZE_AUTHORITY_ACTIVE", title: "Freeze authority is active", detail: "The freeze authority may be able to freeze token accounts." });
  else flags.push({ level: "info", code: "FREEZE_AUTHORITY_REVOKED", title: "Freeze authority is revoked", detail: "The mint account has no freeze authority." });
  if (!mint.initialized) flags.push({ level: "high", code: "MINT_NOT_INITIALIZED", title: "Mint is not initialized", detail: "The mint account does not report initialized status." });
  if (!pairs.length) flags.push({ level: "medium", code: "NO_MARKET_PAIR_FOUND", title: "No indexed DEX pair found", detail: "DexScreener did not return a Solana pair. This can mean no indexed market exists or indexing is delayed." });
  const uniqueOwners = new Set(holders.map(h => h.owner).filter(Boolean));
  if (holders.length && uniqueOwners.size < holders.length * 0.8) flags.push({ level: "medium", code: "OWNER_OVERLAP", title: "Largest accounts share owners", detail: "Some of the largest token accounts resolve to the same owner. This is not proof of coordinated control." });
  const score = Math.min(100,
    (mint.mintAuthority ? 25 : 0) + (mint.freezeAuthority ? 25 : 0) +
    (!mint.initialized ? 30 : 0) + (!pairs.length ? 15 : 0) +
    (holders.length && uniqueOwners.size < holders.length * 0.8 ? 10 : 0)
  );
  return { score, level: score >= 50 ? "high" : score >= 20 ? "medium" : "low", flags, uniqueLargestOwners: uniqueOwners.size };
}
