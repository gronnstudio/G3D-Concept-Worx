import type { Metadata, Viewport } from "next";
import "@fontsource-variable/syne";
import "@fontsource-variable/montserrat";
import "@fontsource/caveat/600.css";
import Schild from "@/components/Schild";
import "./globals.css";
import "./blad.css";

export const metadata: Metadata = {
  title: "GRØNN",
  description: "Van kale grond naar levende tuin.",
  appleWebApp: { capable: true, title: "GRØNN", statusBarStyle: "black" },
  robots: { index: false, follow: false }, // concept: niet vindbaar maken
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#161514" };

/** Alleen op een preview: een deellink met &app=<code> houdt zijn toegang in de adresbalk, zodat de app op het beginscherm hem ook heeft. Een app deelt de aanmelding van de browser niet. */
const TOEGANG = `(function(){try{var c=new URLSearchParams(location.search).get("app");if(c&&/^[A-Za-z0-9_-]{8,80}$/.test(c))history.replaceState(null,"","/?_vercel_share="+c+"&app="+c)}catch(e){}})()`;

/** Weergavekeuzes vóór het eerste beeld. "Rustig" laat elke vraag naar minder beweging met ja antwoorden, zodat alle onderdelen meteen meedoen. */
const KEUZES = `(function(){try{var h=document.documentElement,l=localStorage;if(l.getItem("gronn-tekst")==="groot")h.dataset.tekst="groot";var b=l.getItem("gronn-beweging");if(b){if(b==="rustig")h.dataset.rustig="";var m=window.matchMedia.bind(window);window.matchMedia=function(q){var r=m(q);if(q.indexOf("prefers-reduced-motion")<0)return r;return{matches:b==="rustig",media:q,onchange:null,addEventListener:function(){},removeEventListener:function(){},addListener:function(){},removeListener:function(){},dispatchEvent:function(){return false}}}}}catch(e){}})()`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: KEUZES }} />
        {process.env.VERCEL_ENV === "preview" && <script dangerouslySetInnerHTML={{ __html: TOEGANG }} />}
        {children}
        <Schild />
      </body>
    </html>
  );
}
