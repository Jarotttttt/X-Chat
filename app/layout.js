import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "X-Chat — Minimalist AI Workspace",
  description: "Open-source multi-provider AI chat supporting Grok, Claude, OpenAI, and custom API endpoints.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#09090b] text-[#f4f4f5] antialiased min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
