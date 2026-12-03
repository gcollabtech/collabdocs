import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";

export const metadata: Metadata = {
  title: "CollabDocs - Gestão Inteligente de Contratos & Auditoria de Prazos",
  description: "Portal para importação, leitura automatizada e gestão de contratos com alertas de vencimento e auditoria de conformidade.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CollabDocs"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08090C" },
    { media: "(prefers-color-scheme: light)", color: "#F4F6F9" }
  ]
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className="h-full antialiased dark"
      data-theme="dark"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-sans antialiased transition-colors duration-150 overflow-x-clip">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
