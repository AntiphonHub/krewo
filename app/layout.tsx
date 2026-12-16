import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.KREWO_ORIGIN ?? "http://localhost:3100"),
  openGraph: {
    title: "Krewo — Recursos para gamedev",
    description: "Template de ação e aventura para Unity e oito skills de Blender e Unity.",
    images: [{ url: "/krewo/adventurer.webp", alt: "Gameplay do Adventurer" }],
    locale: "pt_BR",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  title: "Krewo — Recursos para desenvolvedores de jogos",
  description: "Adventurer, um template de ação e aventura em terceira pessoa para Unity, e oito skills de Blender e Unity.",
  other: { "page-type": "software", "site-kind": "gaming" },
};
export const viewport: Viewport = { themeColor: "#101210" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-type="software" className={`${sans.variable} ${mono.variable}`}>
      <body><a className="skip" href="#conteudo">Pular para o conteúdo</a>{children}</body>
    </html>
  );
}
