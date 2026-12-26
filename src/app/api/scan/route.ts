import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bs58 from "bs58";
import { getMintData, getLargestHolders, getDexData } from "@/lib/solana";
import { scoreToken } from "@/lib/analysis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const schema = z.object({ mint: z.string().trim().min(32).max(44) });

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Paste a valid Solana token mint address." }, { status: 400 });
    try {
      if (bs58.decode(parsed.data.mint).length !== 32) throw new Error("invalid key length");
    } catch {
      return NextResponse.json({ error: "That doesn't look like a valid Solana address. Check it and try again." }, { status: 400 });
    }
    const mintAddress = parsed.data.mint;
    const [mint, holders, pairs] = await Promise.all([
      getMintData(mintAddress), getLargestHolders(mintAddress), getDexData(mintAddress)
    ]);
    const risk = scoreToken(mint, holders, pairs);
    return NextResponse.json({
      mint: mintAddress,
      observedAt: new Date().toISOString(),
      slot: mint.slot,
      token: { decimals: mint.decimals, supplyRaw: mint.supplyRaw, initialized: mint.initialized, ownerProgram: mint.ownerProgram },
      authorities: {
        mintAuthority: mint.mintAuthority,
        freezeAuthority: mint.freezeAuthority,
        mintAuthorityRevoked: mint.mintAuthorityRevoked,
        freezeAuthorityRevoked: mint.freezeAuthorityRevoked
      },
      largestHolders: holders,
      marketPairs: pairs,
      risk,
      explanation: null,
      explanationMode: "rules"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The scan could not be completed.";
    const status = /not configured/i.test(message) ? 503 : /does not resolve|not a standard SPL/i.test(message) ? 422 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
