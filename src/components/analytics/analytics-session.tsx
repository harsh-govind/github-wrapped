import { AnalyticsIdentity } from "@/components/analytics/analytics-identity";
import { currentMember } from "@/lib/auth/session";

export async function AnalyticsSession() {
  return <AnalyticsIdentity person={await currentMember()} />;
}
