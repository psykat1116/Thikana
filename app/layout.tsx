import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next"
import { Figtree } from "next/font/google";

import { site } from "@/constant/site";
import AuthMessage from "@/components/AuthMessage";
import Footer from "@/components/Footer";
import Navbar from "@/components/navbar/Navbar";
import MobileNav from "@/components/navbar/MobileNav";
import ModalProvider from "@/provider/ModalProvider";
import ToaterProvider from "@/provider/ToastProvider";
import getCurrentUser from "@/actions/getCurrentUser";

import "./globals.css";

// The navbar depends on the session, so every page is rendered per request
export const dynamic = "force-dynamic";

const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  applicationName: site.name,
  keywords: [
    "Holiday Rentals",
    "Cabins",
    "Beach Houses",
    "Unique Homes",
    "Experiences",
    "Vacation Rentals",
    "Apartments",
    "Beach Rentals",
    "Cabin Rentals",
    "Condo Rentals",
    "Beach House Rentals",
    "Vacation Home Rentals",
    "Vacation Rentals by Owner",
  ],
  authors: [
    {
      name: "Saikat Samanta",
      url: "https://portfolio-one-gilt-34.vercel.app/",
    },
  ],
  publisher: "Vercel",
  openGraph: {
    title: site.title,
    description: site.description,
    url: site.url,
    type: "website",
    locale: "en_IN",
    siteName: site.name,
    images: [
      {
        url: "/OpenGraph.png",
        width: 1200,
        height: 630,
        alt: site.name,
      },
    ],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentUser = await getCurrentUser();
  return (
    <html
      lang="en"
      className={figtree.variable}
      // Tells Next.js to jump, not scroll, to the top of a new page
      data-scroll-behavior="smooth"
    >
      <head>
      <script async src="https://checkout.razorpay.com/v1/checkout.js"></script>
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Navbar currentUser={currentUser} />
        <ToaterProvider />
        <ModalProvider />
        <AuthMessage isLoggedIn={!!currentUser} />
        <main className="flex-1 pb-16">{children}</main>
        <Footer currentUser={currentUser} />
        <MobileNav currentUser={currentUser} />
        <Analytics />
      </body>
    </html>
  );
}
