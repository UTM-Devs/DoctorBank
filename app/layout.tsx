import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./Providers";
import AmbientAura from "@/components/AmbientAura";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Doctor Bank AI · Powered by Google Gemini",
  description:
    "Google Gemini-powered Banking AI Assistant featuring Agent Development Kit workflows, multimodal PDF form filling, and Gemini Live API voice guidance.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-surface text-foreground" suppressHydrationWarning>
        <Providers>
          <AmbientAura />
          {children}
        </Providers>
      </body>
    </html>
  );
}
