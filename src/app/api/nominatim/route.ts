import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") || "";

  if (!q) {
    return NextResponse.json({ error: "missing q param" }, { status: 400 });
  }

  const params = new URLSearchParams({
    q,
    format: "json",
    addressdetails: "1",
    limit: "6",
    email: process.env.NOMINATIM_EMAIL || "",
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      headers: {
        "User-Agent":
          process.env.NOMINATIM_USER_AGENT ||
          `LeMathAstro/1.0 (${
            process.env.NOMINATIM_EMAIL || "https://lemathastro.vercel.app"
          })`,
        Referer: process.env.NOMINATIM_REFERER || "",
        "Accept-Language": "pt-BR,pt,en",
      },
    }
  );

  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
    },
  });
}
