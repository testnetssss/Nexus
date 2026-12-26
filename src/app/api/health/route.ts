import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "NEXUS Scout token scanner",
    rpcConfigured: Boolean(process.env.SOLANA_RPC_URL),
    timestamp: new Date().toISOString()
  });
}
