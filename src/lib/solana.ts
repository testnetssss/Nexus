import bs58 from "bs58";

const RPC = process.env.SOLANA_RPC_URL;
type RpcResult<T> = { result?: T; error?: { message: string } };

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  if (!RPC) throw new Error("SOLANA_RPC_URL is not configured. Add a Helius mainnet RPC URL.");
  const response = await fetch(RPC, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: "nexus-scout", method, params }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Solana RPC returned HTTP ${response.status}`);
  const payload = await response.json() as RpcResult<T>;
  if (payload.error) throw new Error(payload.error.message);
  if (!payload.result) throw new Error("Solana RPC returned no result.");
  return payload.result;
}
export type TokenAccount = { pubkey: string; account: { data: [string, string]; lamports: number } };
export async function getMintData(mint: string) {
  const account = await rpc<{ value: { data: [string, string]; owner: string; lamports: number } | null; context: { slot: number } }>(
    "getAccountInfo", [mint, { encoding: "base64", commitment: "confirmed" }]
  );
  if (!account.value) throw new Error("Address does not resolve to an on-chain account.");
  const raw = Buffer.from(account.value.data[0], "base64");
  if (raw.length < 82) throw new Error("Account is not a standard SPL token mint (unexpected account size).");
  const mintAuthorityOption = raw.readUInt32LE(0);
  const supply = raw.readBigUInt64LE(36).toString();
  const decimals = raw.readUInt8(44);
  const initialized = raw.readUInt8(45) === 1;
  const freezeAuthorityOption = raw.readUInt32LE(46);
  const mintAuthority = mintAuthorityOption ? bs58.encode(raw.subarray(4, 36)) : null;
  const freezeAuthority = freezeAuthorityOption ? bs58.encode(raw.subarray(50, 82)) : null;
  return {
    ownerProgram: account.value.owner, lamports: account.value.lamports, slot: account.context.slot,
    supplyRaw: supply, decimals, initialized, mintAuthority, freezeAuthority,
    mintAuthorityRevoked: !mintAuthority, freezeAuthorityRevoked: !freezeAuthority
  };
}
export async function getLargestHolders(mint: string) {
  const result = await rpc<{ value: { address: string; amount: string; decimals: number; uiAmountString: string }[] }>(
    "getTokenLargestAccounts", [mint, { commitment: "confirmed" }]
  );
  const accounts = result.value;
  const infos = await rpc<{ value: ({ data: [string, string]; owner: string } | null)[] }>(
    "getMultipleAccounts", [accounts.map(a => a.address), { encoding: "base64", commitment: "confirmed" }]
  );
  return accounts.map((a, i) => {
    const info = infos.value[i];
    let owner: string | null = null;
    if (info) {
      const data = Buffer.from(info.data[0], "base64");
      if (data.length >= 64) owner = bs58.encode(data.subarray(32, 64));
    }
    return { tokenAccount: a.address, owner, amount: a.uiAmountString, rawAmount: a.amount };
  });
}
export async function getDexData(mint: string) {
  const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mint}`, { next: { revalidate: 30 } });
  if (!res.ok) return [];
  const json = await res.json() as { pairs?: any[] };
  return (json.pairs ?? []).filter(p => p.chainId === "solana").slice(0, 8).map(p => ({
    dex: p.dexId, pairAddress: p.pairAddress, url: p.url,
    priceUsd: p.priceUsd ?? null, liquidityUsd: p.liquidity?.usd ?? null,
    fdv: p.fdv ?? null, marketCap: p.marketCap ?? null,
    volume24h: p.volume?.h24 ?? null, priceChange24h: p.priceChange?.h24 ?? null,
    baseSymbol: p.baseToken?.symbol ?? null, quoteSymbol: p.quoteToken?.symbol ?? null,
    pairCreatedAt: p.pairCreatedAt ?? null
  }));
}