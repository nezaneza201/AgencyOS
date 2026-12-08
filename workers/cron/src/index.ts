interface Env {
  APP_URL: string;
  CRON_SECRET: string;
}

const JOBS: Record<string, string> = {
  "*/5 * * * *": "/api/cron/agent",
  "5 6 * * *": "/api/cron/daily-report",
};

export default {
  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const path = JOBS[controller.cron];
    if (!path) {
      console.warn("No AgencyOS job configured for cron:", controller.cron);
      return;
    }

    if (!env.APP_URL || !env.CRON_SECRET) {
      throw new Error("APP_URL and CRON_SECRET must be configured as Worker secrets.");
    }

    const baseUrl = env.APP_URL.replace(/\/$/, "");
    const response = await fetch(`${baseUrl}${path}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.CRON_SECRET}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const body = (await response.text()).slice(0, 1000);
      throw new Error(`AgencyOS scheduled endpoint failed (${response.status}): ${body}`);
    }

    console.log("AgencyOS scheduled job completed:", path, await response.text());
  },
};
