import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["600", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "Nkem · Keep your people close", template: "%s · Nkem" },
  description:
    "Nkem helps you stay close to the people who matter: thoughtful messages, questions that bring you closer, and date and hangout ideas around Accra.",
  applicationName: "Nkem",
};

export const viewport: Viewport = {
  themeColor: "#FBF3EC",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${jakarta.variable} antialiased`}>
      <body className="min-h-dvh bg-cream text-ink">
        <div className="relative mx-auto min-h-dvh w-full max-w-md bg-cream sm:shadow-[0_0_60px_rgba(30,26,29,0.08)]">
          {children}
        </div>
      </body>
    </html>
  );
}
