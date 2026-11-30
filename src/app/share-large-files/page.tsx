import {
  IntentLandingPage,
  getIntentLandingMetadata,
} from "@/components/IntentLandingPage";
import { getIntentLanding } from "@/lib/intentLandings";

const page = getIntentLanding("share-large-files");

export const metadata = getIntentLandingMetadata(page);

export default function ShareLargeFilesPage() {
  return <IntentLandingPage page={page} />;
}
