import {
  IntentLandingPage,
  getIntentLandingMetadata,
} from "@/components/IntentLandingPage";
import { getIntentLanding } from "@/lib/intentLandings";

const page = getIntentLanding("hackmd-alternative");

export const metadata = getIntentLandingMetadata(page);

export default function HackmdAlternativePage() {
  return <IntentLandingPage page={page} />;
}
