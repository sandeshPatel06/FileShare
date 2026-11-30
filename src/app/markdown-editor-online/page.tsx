import {
  IntentLandingPage,
  getIntentLandingMetadata,
} from "@/components/IntentLandingPage";
import { getIntentLanding } from "@/lib/intentLandings";

const page = getIntentLanding("markdown-editor-online");

export const metadata = getIntentLandingMetadata(page);

export default function MarkdownEditorOnlinePage() {
  return <IntentLandingPage page={page} />;
}
