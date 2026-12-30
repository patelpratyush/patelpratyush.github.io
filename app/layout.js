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

// Runs before anything is painted, so a saved choice of light never flashes dark.
const SET_THEME = `document.documentElement.dataset.theme="dark";try{if(localStorage.theme==="light")document.documentElement.dataset.theme="light"}catch{}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SET_THEME }} />
        {children}
      </body>
    </html>
  );
}
