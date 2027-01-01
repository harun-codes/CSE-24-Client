import PwaSetup from "./PwaSetup";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/hind-siliguri/400.css";

import "@fontsource/hind-siliguri/600.css";
import "./globals.css";

export const metadata = {
  title: "StudyMate · HSTU CSE 24",
  description:
    "Explore HSTU CSE courses and study resources with StudyMate.",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="motion-safe:has-[#home]:scroll-smooth"
    >
      <body className="bg-background font-sans text-[15px] leading-normal text-foreground">
        <PwaSetup />
        {children}
      </body>
    </html>
  );
}