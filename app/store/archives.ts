import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { open, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { products, type Product } from "../catalog";
import { r2Endpoint } from "./r2-endpoint";

function r2Storage() {
  const endpoint = r2Endpoint();
  const bucket = process.env.KREWO_R2_BUCKET;
  const accessKeyId = process.env.KREWO_R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.KREWO_R2_SECRET_ACCESS_KEY;
  if (!endpoint && !bucket && !accessKeyId && !secretAccessKey && process.env.VERCEL !== "1") return null;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) throw new Error("Cloudflare R2 unavailable");
  return {
    bucket,
    client: new S3Client({
      endpoint,
      region: "auto",
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      maxAttempts: 1,
    }),
  };
}

function inside(root: string, file: string) {
  const path = relative(root, file);
  return path === "" || (path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

async function openLocalArchive(filename: string) {
  const directory = process.env.KREWO_PRIVATE_DIR;
  if (!directory || !isAbsolute(directory)) throw new Error("Private storage unavailable");
  const root = await realpath(directory);
  const app = await realpath(process.cwd());
  if (inside(app, root)) throw new Error("Private storage must be outside the app");

  const path = await realpath(resolve(root, filename));
  if (!inside(root, path) || inside(app, path)) throw new Error("Invalid archive path");
  const file = await open(path, "r");
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size < 1) throw new Error("Archive unavailable");
    return { file, size: stat.size };
  } catch (error) {
    await file.close();
    throw error;
  }
}

function archiveName(product: Product, test: boolean) {
  const filename = products[product].archive;
  return test ? `test-${filename}` : filename;
}

async function checkR2Object(storage: NonNullable<ReturnType<typeof r2Storage>>, key: string) {
  const info = await storage.client.send(
    new HeadObjectCommand({ Bucket: storage.bucket, Key: key }),
    { abortSignal: AbortSignal.timeout(6000) },
  );
  if (!info.ContentLength) throw new Error("Archive unavailable");
}

export async function ensureArchive(product: Product, test: boolean) {
  const filename = archiveName(product, test);
  const storage = r2Storage();
  if (storage) {
    await checkR2Object(storage, filename);
    return;
  }
  const { file } = await openLocalArchive(filename);
  await file.close();
}

export async function archiveResponse(product: Product, test: boolean, headers: Record<string, string>) {
  const filename = archiveName(product, test);
  const disposition = `attachment; filename="${filename}"`;
  const storage = r2Storage();
  if (storage) {
    await checkR2Object(storage, filename);
    const location = await getSignedUrl(storage.client, new GetObjectCommand({
      Bucket: storage.bucket,
      Key: filename,
      ResponseContentDisposition: disposition,
      ResponseContentType: "application/zip",
      ResponseCacheControl: "private, no-store",
    }), { expiresIn: 120 });
    return new Response(null, { status: 303, headers: { ...headers, Location: location } });
  }

  const { file, size } = await openLocalArchive(filename);
  try {
    const stream = file.createReadStream({ autoClose: true });
    const chunks = stream[Symbol.asyncIterator]();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const chunk = await chunks.next();
        if (chunk.done) controller.close();
        else controller.enqueue(new Uint8Array(chunk.value));
      },
      cancel() { stream.destroy(); },
    });
    return new Response(body, {
      headers: {
        ...headers,
        "Content-Type": "application/zip",
        "Content-Length": String(size),
        "Content-Disposition": disposition,
      },
    });
  } catch (error) {
    await file.close();
    throw error;
  }
}
