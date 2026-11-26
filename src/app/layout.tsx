import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Unstuck", template: "%s – Unstuck" },
  description: "Ask your class, not the group chat. Classmates explain, faculty check, and good answers stay findable.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#f4f6f9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster
          position="bottom-left"
          toastOptions={{
            style: {
              background: "#1f2f7a",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              fontFamily: "inherit",
              fontSize: 14,
            },
          }}
        />
      </body>
    </html>
  );
}
