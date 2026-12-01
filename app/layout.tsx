import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Biped Agent",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body className="bg-white text-gray-900 antialiased">{children}</body>
    </html>
  );
}
