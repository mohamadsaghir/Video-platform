import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import MainLayout from "@frontend/components/Layout/MainLayout";
import PageTracker from "./components/PageTracker";
import LoggerFilter from "@frontend/components/LoggerFilter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const metadata = {
  title: "Dammam Road - Premium Video Platform",
  description: "Experience the journey on Dammam Road",
};

import { headers } from "next/headers";

export default async function RootLayout({ children }) {
  // Call headers() to opt into dynamic rendering so the nonce is generated and injected per-request
  const headersList = await headers();
  const nonce = headersList.get("x-nonce") || "";

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <LoggerFilter />
        <PageTracker />
        {children}
      </body>
    </html>
  );
}
