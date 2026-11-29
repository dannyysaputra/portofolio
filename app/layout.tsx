import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import ProgressBar from "@/components/shell/ProgressBar";
import ClickTracker from "@/components/analytics/ClickTracker";
import Backdrop from "@/components/backdrop/Backdrop";
import { profile } from "@/data/profile";
import { skipLinkLabel } from "@/data/sections";
import { earlyInteractionScript } from "@/lib/early-interaction";

// Plus Jakarta Sans: designed in Indonesia by Tokotype for Jakarta's city identity.
// Chosen for brand fit (a Bandung-based engineer), warmth, and readability for
// non-technical readers. See DESIGN.md > Type.
const sans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

// Bricolage Grotesque: the display face for headings and result numbers.
// See DESIGN.md > Type.
const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const siteTitle = `${profile.name} — ${profile.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: {
    default: siteTitle,
    template: `%s | ${profile.name}`,
  },
  description: profile.intro,
  openGraph: {
    title: siteTitle,
    description: profile.intro,
    url: "/",
    siteName: profile.name,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: profile.intro,
  },
};

export const viewport: Viewport = {
  themeColor: "#0f1a2e",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": profile.name,
    "jobTitle": profile.role,
    "url": profile.siteUrl,
    "sameAs": [profile.github, profile.linkedin],
    "description": profile.intro,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Bandung",
      "addressRegion": "West Java",
      "addressCountry": "Indonesia",
    },
  };

  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${sans.variable} ${display.variable}`}>
      <body>
        {/* Records an interaction that lands before hydration, for the 3D backdrop's loader. */}
        <script dangerouslySetInnerHTML={{ __html: earlyInteractionScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
        >
          {skipLinkLabel}
        </a>
        <ProgressBar />
        <Backdrop />
        {children}
        <ClickTracker />
      </body>
    </html>
  );
}
