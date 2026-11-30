import {
  IntentLandingPage,
  getIntentLandingMetadata,
} from "@/components/IntentLandingPage";
import { getIntentLanding } from "@/lib/intentLandings";

const page = getIntentLanding("for-workshops");

export const metadata = getIntentLandingMetadata(page);

export default function WorkshopsPage() {
  return <IntentLandingPage page={page} />;
}
