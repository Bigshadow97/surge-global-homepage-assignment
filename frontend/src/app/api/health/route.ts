export function GET() {
  return Response.json(
    { status: "ok", service: "frontend" },
    { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
}
