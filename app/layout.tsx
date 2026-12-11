import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider, ThemeInitScript } from "@/components/ThemeProvider";

/* Space Grotesk is the single display voice, chosen for a modern
   product/developer character; Inter carries body copy and UI. */
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#07231b",
};

const SITE_TITLE = "Hafiz Nur Rizki | Product-minded frontend developer";
const SITE_DESCRIPTION =
  "Portfolio of Hafiz Nur Rizki, a Computer Science student building digital products across frontend development, UI/UX, data operations, and project coordination.";
const SOCIAL_DESCRIPTION =
  "Interactive portfolio with selected product work, case studies, an interactive portrait, and a playable project plaza.";

export const metadata: Metadata = {
  metadataBase: new URL("https://hafiz-3d-portfolio.vercel.app"),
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
        alt: "Hafiz Nur Rizki portfolio",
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
    >
      <body className="theme-scope min-h-full bg-canvas font-sans text-ink antialiased">
        <ThemeInitScript />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
