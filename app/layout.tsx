import type { Metadata } from "next";
import "./globals.css";
import { SocketProvider } from "./context/SocketContext";

export const metadata: Metadata = {
  title: "Queue Cure — Smart Clinic Queue Management",
  description:
    "Real-time clinic queue management system. Eliminate paper tokens, reduce patient wait times, and streamline your clinic operations with live queue tracking.",
  keywords: [
    "clinic queue management",
    "patient queue system",
    "digital token system",
    "healthcare queue",
    "real-time queue tracking",
  ],
  authors: [{ name: "Queue Cure" }],
  openGraph: {
    title: "Queue Cure — Smart Clinic Queue Management",
    description:
      "Real-time clinic queue management system that eliminates paper tokens and reduces patient wait times.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <SocketProvider>{children}</SocketProvider>
      </body>
    </html>
  );
}
