"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CONSENT_KEY, readConsent, saveConsent, trackPage } from "@/lib/bhaktihub";
import { normalizeTelemetryPath } from "@/lib/page-view-path";

const COOKIE_NOTICE_OPEN_EVENT = "hindu-saints:open-cookie-notice";

export function CookieNotice({ privacyPolicyHref }: { privacyPolicyHref: string }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<string | null>();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setConsent(readConsent());
    function sync(event: StorageEvent) {
      if (!event.key || event.key === CONSENT_KEY) setConsent(readConsent());
    }
    function show() {
      setOpen(true);
    }
    window.addEventListener("storage", sync);
    window.addEventListener(COOKIE_NOTICE_OPEN_EVENT, show);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(COOKIE_NOTICE_OPEN_EVENT, show);
    };
  }, []);

  useEffect(() => {
    if (consent && consent !== "decline") trackPage(pathname);
  }, [pathname, consent]);

  function choose(allow: boolean) {
    const saved = saveConsent(allow);
    setConsent(saved ?? "decline");
    setFailed(!saved);
    setOpen(!saved && allow);
  }

  if (!open && !(consent === null && normalizeTelemetryPath(pathname))) return null;

  return (
    <aside className="cookie-notice" aria-labelledby="cookie-notice-title">
      <div className="cookie-notice__content">
        <h2 id="cookie-notice-title">Cookies and privacy</h2>
        <p>
          We use essential storage and count visits and errors without cookies. With your permission,
          we also store a random ID in this browser so BhaktiHub can measure repeat visits to public
          pages. Your page history may reveal religious interests. You can change your choice in Cookie settings.
        </p>
        {failed && <p role="alert">We couldn’t save your choice. Optional analytics are off for this visit.</p>}
        <a href={privacyPolicyHref} target="_blank" rel="noopener noreferrer">
          Read the privacy policy
        </a>
      </div>
      <div className="cookie-notice__actions">
        <button className="button button--secondary" onClick={() => choose(false)} type="button">
          Decline analytics
        </button>
        <button className="button button--secondary" onClick={() => choose(true)} type="button">
          Allow analytics
        </button>
      </div>
    </aside>
  );
}

export function CookieNoticeTrigger() {
  function openNotice() {
    window.dispatchEvent(new Event(COOKIE_NOTICE_OPEN_EVENT));
  }

  return (
    <button className="site-footer__legal-link" onClick={openNotice} type="button">
      Cookie settings
    </button>
  );
}
