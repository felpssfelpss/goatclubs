import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { getSiteSettings } from "@/modules/settings/queries";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: {
      default: `${settings.siteName} | ${settings.siteTagline}`,
      template: `%s | ${settings.siteName}`,
    },
    description: settings.homeDescription,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const darkAccent = settings.themeColorsJson?.dark?.accent || "#C4F82A";
  const lightAccent = settings.themeColorsJson?.light?.accent || "#65A30D";

  const dynamicThemeCss = `
    :root { --accent-primary: ${lightAccent}; }
    .dark { --accent-primary: ${darkAccent}; }
  `;

  return (
    <html lang="pt-BR" suppressHydrationWarning className={inter.variable}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: dynamicThemeCss }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <ThemeProvider>
          {children}
          <Toaster richColors position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
