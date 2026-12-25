import Script from "next/script";
import { APP_ORIGIN, CLARITY_ID } from "@/constants";
import { APP_URL } from "@/lib/app-url";
import { appEnv } from "@/lib/env";

export function Clarity() {
  if (appEnv() !== "production" || APP_URL !== APP_ORIGIN) return null;
  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "${CLARITY_ID}");`}
    </Script>
  );
}
