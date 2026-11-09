import "server-only";

export function cmsUrl(path: string): URL {
  const base = new URL(process.env.STRAPI_URL || "http://127.0.0.1:1337");
  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username || base.password || base.pathname !== "/" ||
    base.search || base.hash
  ) {
    throw new Error("STRAPI_URL must be an HTTP(S) origin without credentials.");
  }
  return new URL(path, base);
}

export class CmsRequestError extends Error {
  constructor(public status: number) {
    super(`CMS content request failed (${status}).`);
  }
}

/** Public rendering always reads published entries; no persistent fetch cache. */
export async function getPublishedContent<T>(
  resource: string,
  query: Record<string, string> = {},
): Promise<T> {
  if (!/^[a-z0-9-]+$/.test(resource)) {
    throw new Error("Invalid CMS resource.");
  }
  const token = process.env.STRAPI_API_TOKEN?.trim();
  if (!token) throw new Error("STRAPI_API_TOKEN is required for content reads.");

  const url = cmsUrl(`/api/${resource}`);
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set("status", "published");

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new CmsRequestError(response.status);
  return response.json() as Promise<T>;
}

/** Uses Strapi's built-in readiness endpoint; no content model/token required. */
export async function getCmsStatus(): Promise<"available" | "unavailable"> {
  try {
    const response = await fetch(cmsUrl("/_health"), {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    return response.status === 204 ? "available" : "unavailable";
  } catch {
    return "unavailable";
  }
}
