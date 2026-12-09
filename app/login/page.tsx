"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import Script from "next/script";
import TopNav from "@/components/TopNav";
import { DoctorBankLogo, GeminiSparkle } from "@/components/GeminiBankLogo";

type GsiCredentialResponse = { credential?: string };
type GsiId = {
  initialize: (config: {
    client_id: string;
    callback: (response: GsiCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    use_fedcm_for_button?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GsiId } };
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export default function LoginPage() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState<string | null>(
    CLIENT_ID ? null : "Google sign-in isn't configured yet (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID)."
  );

  const handleCredential = useCallback(
    async (response: GsiCredentialResponse) => {
      if (!response.credential) {
        setError("Google didn't return a sign-in token. Please try again.");
        return;
      }
      setError(null);
      const result = await signIn("google-identity", {
        credential: response.credential,
        redirect: false,
      });
      if (result?.ok) {
        router.push("/chat");
        router.refresh();
      } else {
        setError("We couldn't sign you in. Your account may be suspended, or the sign-in expired.");
      }
    },
    [router]
  );

  useEffect(() => {
    if ((!scriptReady && !window.google?.accounts?.id) || !CLIENT_ID || !buttonRef.current || !window.google) return;
    buttonRef.current.innerHTML = "";
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: handleCredential,
      ux_mode: "popup",
      use_fedcm_for_button: true,
    });
    window.google.accounts.id.renderButton(buttonRef.current, {
      type: "standard",
      theme: resolvedTheme === "dark" ? "filled_black" : "outline",
      size: "large",
      text: "signin_with",
      shape: "pill",
      logo_alignment: "left",
      width: 280,
    });
  }, [scriptReady, handleCredential, resolvedTheme]);

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <TopNav />

      <div className="min-h-dvh bg-surface flex items-center justify-center px-4 pt-24 pb-8">
        <div className="m3-card w-full max-w-md p-8 sm:p-10 flex flex-col items-center text-center shadow-2xl shadow-black/10">
          <div className="mb-6">
            <DoctorBankLogo size={68} />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-high border border-outline px-3 py-1 text-[11px] font-semibold text-brand-primary mb-3">
            <GeminiSparkle className="w-3.5 h-3.5" />
            <span>Powered by Google Gemini</span>
          </div>

          <h1 className="text-2xl font-extrabold text-foreground mb-1">
            Sign in to Doctor Bank AI
          </h1>
          <p className="text-sm text-brand-muted mb-7">
            Access ADK Banking Agents, PDF Form Filling, and Gemini Live Voice.
          </p>

          <div ref={buttonRef} className="min-h-[44px] flex justify-center" />

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-500 font-medium">
              {error}
            </p>
          )}

          <p className="mt-7 text-xs text-brand-muted leading-relaxed">
            Sign-in uses Google Identity Services. Doctor Bank AI never sees your Google password
            and is an independent AI banking assistant not affiliated with any bank.
          </p>
        </div>
      </div>
    </>
  );
}
