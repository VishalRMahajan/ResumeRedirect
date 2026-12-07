import SettingsPanel from "./SettingsPanel";
import { getNotificationSettingsStatus } from "@/lib/notifications/dispatcher";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return <SettingsPanel {...getNotificationSettingsStatus()} />;
}
