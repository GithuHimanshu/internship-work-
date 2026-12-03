import type { Metadata } from "next";
import LandingPage from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "Forme — Your gym life, in rhythm",
  description: "A calmer member experience for gym classes, membership details, and your next training session.",
};

export default function HomePage() {
  return <LandingPage />;
}
