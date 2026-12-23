import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Runmark — Every red build explains itself",
  description:
    "Monitor GitHub Actions workflows, detect failures, and get evidence-backed root causes with verified log citations.",
  icons: {
    icon: [{ url: "/runmark%20logo.svg", type: "image/svg+xml" }],
    shortcut: "/runmark%20logo.svg",
    apple: "/runmark%20logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${mono.variable} ${serif.variable}`}
    >
      <body className="font-sans antialiased bg-[#faf8f5] text-[#181715]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
