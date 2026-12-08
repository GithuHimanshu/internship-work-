import type { Metadata } from "next";
import LandingPage from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "Forme — Your gym workspace",
  description:
    "Manage gym member and trainer profiles, assignments, and account details in one workspace.",
};

export default function HomePage() {
  return <LandingPage />;
}
