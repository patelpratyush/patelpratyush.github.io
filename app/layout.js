import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.patelpratyush.com";
const title = "Pratyush Patel, software engineer";
const description =
  "I build software that checks other software: authorization engines, data validation, and distributed systems testing.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>{children}</body>
    </html>
  );
}
