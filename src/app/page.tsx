"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { ResumeConfig } from "../../ResumeConfig";
import { useSearchParams } from "next/navigation";
import Script from "next/script";

import { AnimatedLogo } from "../components/AnimatedLogo";
import ProgressBar from "../components/ProgressBar";

const clarityProjectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();
const isValidClarityProjectId = /^[A-Za-z0-9_-]{1,64}$/.test(
  clarityProjectId ?? "",
);

interface SearchParamsHandlerProps {
  onSourceReceived: (source: string) => void;
}

function ClarityScript() {
  if (!isValidClarityProjectId || !clarityProjectId) return null;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${clarityProjectId}");`}
    </Script>
  );
}

function SearchParamsHandler({ onSourceReceived }: SearchParamsHandlerProps) {
  const searchParams = useSearchParams();
  const sourceParam =
    searchParams.get("Src")?.trim() || searchParams.get("src")?.trim() || null;

  useEffect(() => {
    onSourceReceived(sourceParam || "Unknown");
  }, [sourceParam, onSourceReceived]);

  return null;
}

export default function Home() {
  const { resumeUrl } = ResumeConfig;
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [source, setSource] = useState("Unknown");
  const notificationSentRef = useRef(false);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = resumeUrl ?? "";
    document.head.appendChild(link);

    const timer = window.setTimeout(() => setIsRedirecting(true), 100);
    return () => {
      window.clearTimeout(timer);
      if (document.head.contains(link)) document.head.removeChild(link);
    };
  }, [resumeUrl]);

  const handleRedirectComplete = useCallback(() => {
    if (!notificationSentRef.current) {
      notificationSentRef.current = true;
      const data = new Blob(
        [JSON.stringify({ eventId: crypto.randomUUID(), source })],
        { type: "application/json" },
      );

      if (
        !navigator.sendBeacon ||
        !navigator.sendBeacon("/api/notify-view", data)
      ) {
        void fetch("/api/notify-view", {
          method: "POST",
          body: data,
          keepalive: true,
        }).catch(() => undefined);
      }
    }
    window.location.href = resumeUrl ?? "";
  }, [resumeUrl, source]);

  return (
    <main className="resume-loader min-h-screen bg-background text-foreground">
      <ClarityScript />
      <Suspense fallback={null}>
        <SearchParamsHandler onSourceReceived={setSource} />
      </Suspense>
      <section
        className="flex min-h-screen flex-col items-center justify-center px-6"
        aria-label="Loading resume"
      >
        <AnimatedLogo className="loading-logo" />
        <div className="mt-10 w-full max-w-[18rem]">
          <ProgressBar
            onComplete={handleRedirectComplete}
            disabled={!isRedirecting}
            duration={3400}
          />
          <p className="mt-5 text-center text-xs text-muted-foreground">
            In case it does not redirect, use this link{" "}
            <a
              href={resumeUrl}
              className="font-semibold text-foreground underline decoration-[var(--coral)] decoration-1 underline-offset-4 hover:text-[var(--teal)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              Click here
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
