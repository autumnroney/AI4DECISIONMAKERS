import Anthropic from "@anthropic-ai/sdk";
import { liveConfig, startAnalysis } from "@/lib/live";
import type { CompanyProfile } from "@/lib/types";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);

export async function POST(req: Request) {
  if (!liveConfig()) {
    return Response.json({ error: "Live analysis is not configured on this server." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const options = Array.isArray(body.options) ? body.options.slice(0, 4) : [];
  const profile: CompanyProfile = {
    name: str(body.name),
    industry: str(body.industry),
    location: str(body.location),
    locations: Number.isFinite(num(body.locations)) ? num(body.locations) : undefined,
    revenue: num(body.revenue),
    operatingMargin: num(body.operatingMargin),
    cash: num(body.cash),
    debt: num(body.debt),
    options: options.map((o: Record<string, unknown>, i: number) => ({
      id: "ABCD"[i],
      name: str(o?.name, 120),
      description: str(o?.description, 500),
    })),
  };
  const missing =
    !profile.name || !profile.industry || [profile.revenue, profile.operatingMargin, profile.cash, profile.debt].some(Number.isNaN) ||
    profile.options.length < 2 || profile.options.some((o) => !o.name || !o.description);
  if (missing) return Response.json({ error: "Please fill in every field and at least two options." }, { status: 400 });

  try {
    const id = await startAnalysis(profile);
    return Response.json({ id });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "The server's Claude API credentials are missing or invalid." }, { status: 503 });
    }
    if (err instanceof Anthropic.APIError) {
      return Response.json({ error: `The Claude API returned an error (${err.status}).` }, { status: 502 });
    }
    return Response.json({ error: "Could not start the analysis." }, { status: 500 });
  }
}
