export function r2Endpoint() {
  const value = process.env.KREWO_R2_ENDPOINT;
  if (!value) return null;
  const endpoint = new URL(value);
  if (endpoint.href !== `${endpoint.origin}/`
      || !/^https:\/\/[a-f0-9]{32}(?:\.(?:eu|us|fedramp))?\.r2\.cloudflarestorage\.com$/.test(endpoint.origin)) {
    throw new Error("Invalid Cloudflare R2 endpoint");
  }
  return endpoint.origin;
}
