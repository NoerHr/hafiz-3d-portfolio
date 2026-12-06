import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider, ThemeInitScript } from "@/components/ThemeProvider";

// Research §4: one grotesk (Space Grotesk display) + Inter body, max 2
// families. Loaded via next/font (self-hosted at build) so there is no
// render-blocking Google Fonts request at runtime.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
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
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} h-full scroll-smooth`}
      suppressHydrationWarning
    >      <body className="theme-scope min-h-full bg-navy-deep font-sans text-offwhite antialiased">
        <ThemeInitScript />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
