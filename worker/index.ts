import { contractorReferences } from "../lib/contractor-references.mjs";
import { repairPhotos } from "../lib/repair-photos.mjs";
import { repairResources } from "../lib/repair-resources.mjs";
import { rehabCostSummary } from "../lib/rehab-cost-summary.mjs";
import { supabaseData } from "../lib/supabase-data.mjs";
import { homeManualRecords } from "../lib/home-manual-records.mjs";
import { contractorDirectory } from "../lib/contractor-directory.mjs";
import { repairGuide } from "../lib/repair-guide.mjs";
import { quoteScan } from "../lib/quote-scan.mjs";
import { quoteHelp } from "../lib/quote-help.mjs";
import { repairRecords } from "../lib/repair-records.mjs";
import { aiSettings } from "../lib/ai-settings.mjs";
import { photoHelp } from "../lib/photo-help.mjs";
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const pathname = new URL(request.url).pathname;
    if (["/api/repair-records", "/api/repair-records/quotes"].includes(pathname)) return repairRecords(request, env);
    if (["/settings/ai", "/api/ai-settings"].includes(pathname)) return aiSettings(request, env);
    if (pathname === "/api/contractor-references") return contractorReferences(request, env.DB);
    if (pathname === "/api/repair-photos") return repairPhotos(request, env);
    if (pathname === "/api/repair-resources") return repairResources(request);
    if (["/api/contractors", "/api/home-manual", "/api/rehab-cost-summary"].includes(pathname)) {
      let data;
      try { data = supabaseData(env); } catch {
        return Response.json({error:"Shared storage is unavailable."}, {status:503});
      }
      if (pathname === "/api/rehab-cost-summary") return rehabCostSummary(request, data);
      return pathname === "/api/contractors"
        ? contractorDirectory(request, env.DB, data)
        : homeManualRecords(request, data);
    }
    if (new URL(request.url).pathname === "/api/repair-guide") return repairGuide(request, env);
    if (new URL(request.url).pathname === "/api/quote-scan") return quoteScan(request, env);
    if (new URL(request.url).pathname === "/api/quote-help") return quoteHelp(request, env);
    if (["/api/photo-help", "/api/photo-help/status"].includes(new URL(request.url).pathname)) return photoHelp(request, env);
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

export default worker;
