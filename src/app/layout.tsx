import type { Metadata } from "next";
import { Albert_Sans, Lato, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const albertSans = Albert_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-albert-sans",
});

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "AfyaCore EMR",
  description: "Offline-first Electronic Medical Record & Clinical Decision Support System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${albertSans.variable} ${lato.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-surface-canvas text-on-surface font-sans antialiased">
        {children}
      </body>
    </html>
  );
}