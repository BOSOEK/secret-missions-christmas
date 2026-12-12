import { Landing, landingMetadata } from "@/components/Landing";

export const metadata = landingMetadata("en");

export default function Home() {
  return <Landing lang="en" />;
}
