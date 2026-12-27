import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.patelpratyush.com";
const title = "Pratyush Patel, software engineer";
const description =
  "Pratyush Patel is a forward deployed engineer at Tata Consultancy Services. Projects, experience and contact.";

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
