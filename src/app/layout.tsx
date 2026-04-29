import type { Metadata } from "next";
import { Cormorant_Garamond, Geist_Mono, Manrope } from "next/font/google";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const displayFont = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const bodyFont = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "L\u00eaMathAstro",
  description: "L\u00eaMathAstro | Astrologia ocidental, chinesa e vedica",
  icons: {
    icon: "pisces.png",
  },
  openGraph: {
    title: "L\u00eaMathAstro",
    description: "L\u00eaMathAstro | Astrologia ocidental, chinesa e vedica",
    url: "https://lemathastro.vercel.app/",
    siteName: "L\u00eaMathAstro",
    images: [
      {
        url: "https://lemathastro.vercel.app/preview.png",
        width: 1200,
        height: 630,
        alt: "Preview do L\u00eaMathAstro",
      },
    ],
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "L\u00eaMathAstro",
    description: "L\u00eaMathAstro | Astrologia ocidental, chinesa e vedica",
    images: ["https://lemathastro.vercel.app/preview.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${bodyFont.variable} ${displayFont.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
