import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

/**
 * Marketing layout — applies only to the (marketing) route group.
 * Adds the site Navbar and Footer. The /dashboard route is outside
 * this group and therefore never receives these elements.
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
    </>
  );
}
