import { ActionNoticeProvider } from "@/components/marketing/action-notice-provider";
import { LandingPage } from "@/components/marketing/landing-page";

export default function Home() {
  return (
    <ActionNoticeProvider>
      <LandingPage />
    </ActionNoticeProvider>
  );
}
