import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import PageContainer from "@/components/layout/PageContainer";
import ClickTracker from "@/components/analytics/ClickTracker";
import { profile } from "@/data/profile";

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
  description: profile.positioning,
  openGraph: {
    title: siteTitle,
    description: profile.positioning,
    url: "/",
    siteName: profile.name,
    type: "website",
    locale: "en_US",
    images: [profile.ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: profile.positioning,
    images: [profile.ogImage.url],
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
    "description": profile.positioning,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Bandung",
      "addressRegion": "West Java",
      "addressCountry": "Indonesia",
    },
  };

  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <PageContainer>{children}</PageContainer>
        <ClickTracker />
      </body>
    </html>
  );
}
