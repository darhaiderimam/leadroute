import { appConfig } from "@/lib/config";
import { getServices } from "@/lib/services";
import { AdminConsole } from "./AdminConsole";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  const { router, logger } = getServices();

  return (
    <AdminConsole
      rules={router.getRules()}
      initialDeliveries={logger.recent(20)}
      dryRun={appConfig.dryRun()}
    />
  );
}
