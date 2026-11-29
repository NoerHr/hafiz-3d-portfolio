import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#0f2440",
};

export const metadata: Metadata = {
  title: "Hafiz Nur Rizki — Developer · Data · Builder",
  description:
    "Hafiz Nur Rizki is a Computer Science student and software engineer (TypeScript, React, Next.js) specialising in Data Analysis & Validation, IT Project Management and Software Engineering. Portfolio: WRM Board, CreatorKit AI, AI Comment Filter and more.",
  openGraph: {
    title: "Hafiz Nur Rizki — Developer · Data · Builder",
    description:
      "Computer Science student, software engineer, data & supply-chain builder. Projects, proof, and a 3D spider-hero alter ego.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-full bg-navy-deep font-sans text-offwhite antialiased">
        {children}
      </body>
    </html>
  );
}
