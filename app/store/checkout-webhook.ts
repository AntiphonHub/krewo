import { createHmac, timingSafeEqual } from "node:crypto";

// Public key from AbacatePay's V2 webhook verification documentation.
const publicKey = "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeUOtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKkzvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTady6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9";

function equal(expected: string, received: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(received);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function validWebhookSecret(request: Request, secret: string) {
  const supplied = request.headers.get("x-webhook-secret") ?? new URL(request.url).searchParams.get("webhookSecret");
  return supplied !== null && equal(secret, supplied);
}

export async function signedWebhookBody(request: Request) {
  const reader = request.body?.getReader();
  const signature = request.headers.get("x-webhook-signature");
  if (!reader || !signature) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 64 * 1024) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = Buffer.concat(chunks, size);
  const expected = createHmac("sha256", publicKey).update(bytes).digest("base64");
  return equal(expected, signature) ? bytes.toString("utf8") : null;
}
