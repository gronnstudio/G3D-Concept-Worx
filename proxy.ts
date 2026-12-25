import { NextResponse, type NextRequest } from "next/server";

/** Beelden, modellen en lettertypen van de site zijn er voor de site: een ander domein mag ze niet inladen, en rechtstreeks openen in een tabblad kan ook niet. Zonder deze kop (oude browser, de beeldverkleiner van Next zelf) gaat alles gewoon door. */
export function proxy(r: NextRequest) {
  const van = r.headers.get("sec-fetch-site"), voor = r.headers.get("sec-fetch-dest");
  if (van === "cross-site" || voor === "document" || voor === "iframe" || voor === "embed" || voor === "object") return new NextResponse("Niet beschikbaar.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  return NextResponse.next();
}
export const config = { matcher: ["/projecten/:pad*", "/nick/:pad*", "/studio/:pad*", "/blog/:pad*", "/sfeer/:pad*", "/borderpakketten/:pad*", "/model/:pad*", "/film/:pad*", "/geluid/:pad*", "/bon/:pad*", "/lagen/:pad*", "/leven/:pad*", "/brand/:pad*", "/tafel.jpg", "/tafel-staand.jpg", "/stappen.jpg", "/_next/image"] };
