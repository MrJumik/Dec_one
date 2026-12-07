import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

import { AppProviders } from "@/components/providers/app-providers";
import { Toaster } from "@/components/ui/sonner";
import { LOCALE_COOKIE_NAME, resolveLocale } from "@/i18n/locale";
import { readServerSession } from "@/lib/auth/server-session";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
  const messages = (await import(`../../messages/${locale}.json`)).default as {
    metadata: { appTitle: string; appDescription: string };
  };

  return {
    title: messages.metadata.appTitle,
    description: messages.metadata.appDescription,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialSession = await readServerSession();
  const locale = resolveLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
  const messages = await getMessages();
  const themeCookie = cookieStore.get("december-one-theme")?.value;
  const initialThemeClass = themeCookie === "light" ? "light" : "dark";

  return (
    <html lang={locale} className={initialThemeClass} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var c=document.cookie.split('; ').find(function(e){return e.indexOf('december-one-theme=')===0});var v=(window.localStorage.getItem('december-one-theme')||(c?c.split('=')[1]:null));if(['light','dark','system'].indexOf(v)<0)v='dark';var light=v==='light'||(v==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches);var r=document.documentElement;r.classList.toggle('light',light);r.classList.toggle('dark',!light);r.style.colorScheme=light?'light':'dark';}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${inter.variable} min-h-screen font-sans antialiased`} suppressHydrationWarning>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AppProviders initialSession={initialSession}>
            {children}
            <Toaster position="bottom-right" richColors closeButton />
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
