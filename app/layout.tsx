import "@fontsource-variable/inter/index.css";

import "./styles.css";
import "./mobile.css";
export const metadata = {
  title: "LinkVault — Моя библиотека",
  description: "Сайты, инструменты и вдохновение в одном месте",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/apple.png" },
  appleWebApp: {
    capable: true,
    title: "LinkVault",
    statusBarStyle: "black-translucent",
  },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0d12",
  interactiveWidget: "resizes-content",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
