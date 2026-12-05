import { corsHeaders } from "./cors.ts";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }

  toResponse(req: Request): Response {
    return jsonResponse(req, { error: this.message }, this.status);
  }
}

export function jsonResponse(
  req: Request,
  body: unknown,
  status = 200,
  setCookies: string[] = [],
): Response {
  const headers = new Headers({
    ...corsHeaders(req),
    "Content-Type": "application/json; charset=utf-8",
  });
  for (const cookie of setCookies) headers.append("Set-Cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
}
