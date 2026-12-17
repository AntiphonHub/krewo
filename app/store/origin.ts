const productionOrigin = "https://www.krewo.app";

export function shopOrigin() {
  const deployment = process.env.VERCEL_ENV;
  const hosted = deployment === "production" || deployment === "preview"
    || (process.env.VERCEL === "1" && deployment !== "development");
  const configured = process.env.KREWO_ORIGIN?.trim();
  const origin = configured ? new URL(configured) : null;
  const loopback = origin && (origin.hostname === "localhost" || origin.hostname === "127.0.0.1");

  if (origin && (origin.username || origin.password || origin.href !== `${origin.origin}/`
      || (origin.protocol !== "https:" && !(loopback && origin.protocol === "http:")))) {
    throw new Error("Invalid store origin");
  }

  if (!hosted) return origin ?? new URL("http://localhost:3100");

  if (deployment === "preview") {
    if (origin && !loopback) return origin;
    const hostname = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
    if (!hostname || !/^[a-z0-9][a-z0-9.-]*\.vercel\.app$/i.test(hostname)) {
      throw new Error("Configure KREWO_ORIGIN for this preview");
    }
    return new URL(`https://${hostname}`);
  }

  if (!origin || loopback || origin.origin === "https://krewo.app") return new URL(productionOrigin);
  return origin;
}
