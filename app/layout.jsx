import "./globals.css";

export const metadata = {
  title: "Operasyon Otomasyonu",
  description: "Kurumlar arasi operasyon takibi icin Faz 1 MVP paneli",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
