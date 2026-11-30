import {
  IntentLandingPage,
  getIntentLandingMetadata,
} from "@/components/IntentLandingPage";
import { getIntentLanding } from "@/lib/intentLandings";

const page = getIntentLanding("phone-to-pc-transfer");

export const metadata = getIntentLandingMetadata(page);

export default function PhoneToPcTransferPage() {
  return <IntentLandingPage page={page} />;
}
