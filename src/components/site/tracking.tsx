"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { CONSENT_KEY, getConsent, pixel, setConsent, track } from "@/lib/client/track";

/** First-party page-view tracking (one event per route change). */
export function PageTracker() {
  const path = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    track("page_view");
    if (path === "/menu") track("menu_view");
  }, [path]);
  return null;
}

type PixelCfg = { enabled: boolean; pixelId: string; requireConsent: boolean };

/**
 * Meta Pixel loader. Loads only when: enabled in admin + valid ID + (consent granted OR consent not required).
 * PageView is fired once per path; commerce events are fired from the components that own them.
 */
export function MetaPixel({ cfg }: { cfg: PixelCfg }) {
  const path = usePathname();
  const [allowed, setAllowed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const check = () => setAllowed(cfg.enabled && !!cfg.pixelId && (!cfg.requireConsent || getConsent() === "granted"));
    check();
    window.addEventListener("rp-consent", check);
    return () => window.removeEventListener("rp-consent", check);
  }, [cfg]);

  useEffect(() => {
    if (!loaded || lastPath.current === path) return;
    lastPath.current = path;
    pixel("PageView");
  }, [loaded, path]);

  if (!allowed) return null;
  const init = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${cfg.pixelId}');`;
  return <Script id="meta-pixel" strategy="afterInteractive" onReady={() => setLoaded(true)} dangerouslySetInnerHTML={{ __html: init }} />;
}

export function ConsentBanner({ cfg }: { cfg: PixelCfg }) {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(cfg.enabled && cfg.requireConsent && !localStorage.getItem(CONSENT_KEY)); }, [cfg]);
  if (!show) return null;
  const choose = (v: "granted" | "denied") => { setConsent(v); setShow(false); };
  return (
    <div role="dialog" aria-label="Cookie consent" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl card p-4 shadow-xl">
      <p className="text-sm">We use cookies and Meta Pixel to measure ads and improve your experience. You can accept or decline marketing tracking.</p>
      <div className="mt-3 flex justify-end gap-2">
        <button className="btn-ghost btn-sm" onClick={() => choose("denied")}>Decline</button>
        <button className="btn-primary btn-sm" onClick={() => choose("granted")}>Accept</button>
      </div>
    </div>
  );
}
