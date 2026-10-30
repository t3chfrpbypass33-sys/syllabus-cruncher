"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import { GA_MEASUREMENT_ID, hasAnalyticsConsent } from "@/lib/analytics";
export function GoogleAnalytics() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setAllowed(hasAnalyticsConsent()), 0);
    const handle = (event: Event) => setAllowed(Boolean((event as CustomEvent<{analytics?: boolean}>).detail?.analytics));
    window.addEventListener("sc_consent_updated", handle);
    return () => { window.clearTimeout(id); window.removeEventListener("sc_consent_updated", handle); };
  }, []);
  if (!allowed || !GA_MEASUREMENT_ID) return null;
  return <>
    <Script strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
    <Script id="google-analytics-init" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}',{send_page_view:false,anonymize_ip:true});` }} />
  </>;
}
