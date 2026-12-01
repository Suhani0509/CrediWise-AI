import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AskRollieBubble } from "@/components/chat/AskRollieBubble";

/**
 * Marketing layout — applies only to the (marketing) route group.
 * Adds the site Navbar, Footer, and the floating Ask Rollie assistant bubble.
 * The /dashboard route is outside this group.
 */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
      <AskRollieBubble />
    </>
  );
}
