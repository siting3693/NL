import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { WebsiteHistoryRefresh } from "@/components/website/website-history-refresh";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "NL BizFlow | Service Business Management Platform",
    template: "%s | NL BizFlow",
  },
  description:
    "NL BizFlow is being developed to help small service businesses create a professional website and organise services, customer requests and appointments in one place.",
  openGraph: {
    type: "website",
    title: "NL BizFlow | Service Business Management Platform",
    description:
      "A planned platform for small service businesses to create a professional website and organise day-to-day service workflows.",
    siteName: "NL BizFlow",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "NL BizFlow | Service Business Management Platform",
    description:
      "A planned platform for small service businesses to create a professional website and organise day-to-day service workflows.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakartaSans.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full">
        {children}
        <WebsiteHistoryRefresh />
      </body>
    </html>
  );
}
