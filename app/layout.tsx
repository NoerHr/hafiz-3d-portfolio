import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider, ThemeInitScript } from "@/components/ThemeProvider";

export const viewport: Viewport = {
  themeColor: "#0f2440",
};

const SITE_TITLE = "Hafiz Nur Rizki — Developer · Data · Builder";
const SITE_DESCRIPTION =
  "Hafiz Nur Rizki is a Computer Science student and software engineer (TypeScript, React, Next.js) specialising in Data Analysis & Validation, IT Project Management and Software Engineering. Portfolio: WRM Board, CreatorKit AI, AI Comment Filter and more.";
const SOCIAL_DESCRIPTION =
  "Computer Science student, software engineer, data & supply-chain builder. Projects, proof, and a 3D spider-hero alter ego.";

// No domain confirmed yet, so no canonical URL and no OG url — those need
// metadataBase once the domain is decided. OG/Twitter images use the
// relative /og.png for now (absolute URLs come with the domain).
export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SOCIAL_DESCRIPTION,
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Hafiz Nur Rizki — Software Engineer · Data Operations · Computer Science Student",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SOCIAL_DESCRIPTION,
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full scroll-smooth" suppressHydrationWarning>
      <body className="theme-scope min-h-full bg-navy-deep font-sans text-offwhite antialiased">
        <ThemeInitScript />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
