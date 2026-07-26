import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Amdox Enterprise ERP Suite",
  description: "Next-Generation Intelligent Resource Planning Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
