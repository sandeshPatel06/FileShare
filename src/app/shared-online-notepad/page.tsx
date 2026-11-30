import {
  IntentLandingPage,
  getIntentLandingMetadata,
} from "@/components/IntentLandingPage";
import { getIntentLanding } from "@/lib/intentLandings";

const page = getIntentLanding("shared-online-notepad");

export const metadata = getIntentLandingMetadata(page);

export default function SharedOnlineNotepadPage() {
  return <IntentLandingPage page={page} />;
}
