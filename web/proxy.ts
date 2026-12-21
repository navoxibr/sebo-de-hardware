import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const destino = `${url.pathname}${url.search}`;
  if (!request.cookies.has("sebo_sessao")) {
    const entrar = new URL("/entrar", request.url);
    entrar.searchParams.set("volta", destino);
    return NextResponse.redirect(entrar);
  }

  const headers = new Headers(request.headers);
  headers.set("x-sebo-destino-conta", destino);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/conta/:path*"] };
