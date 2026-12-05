import type { Metadata } from "next";
import { CatalogProvider } from "@/features/catalog/CatalogProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "دامون — پنل مدیریت",
  description: "مدیریت کاتالوگ PLIST دامون هایپرصنعت",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <CatalogProvider>{children}</CatalogProvider>
      </body>
    </html>
  );
}
