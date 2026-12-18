import type { Metadata, Viewport } from "next";
import { Inter, Mozilla_Headline } from "next/font/google";
import { HidrataStores } from "@/components/layout/hidrata-stores";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

/** Fonte da logo oficial (Mozilla Headline, OFL). Usada nos títulos. */
const display = Mozilla_Headline({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"], // eixo de largura: títulos do hero usam a versão condensada
});

export const metadata: Metadata = {
  title: {
    default: "Sebo de Hardware",
    template: "%s | Sebo de Hardware",
  },
  description:
    "Peças de informática usadas, testadas e com garantia. Compre placas de vídeo, processadores, memórias e SSDs por muito menos que novas.",
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#conteudo"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:rounded-full focus-visible:bg-petroleo focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-papel"
        >
          Pular para o conteúdo
        </a>
        <HidrataStores />
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
