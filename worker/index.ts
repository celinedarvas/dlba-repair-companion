import {repairCosts,costResearchSummary} from '../lib/repair-costs.mjs';
import {serveBuildAsset,preventStalePage} from "../lib/build-assets.mjs";
import {supabaseSettings,isConnectionOwner} from "../lib/supabase-settings.mjs";
import {supabaseEnvironment,readSupabaseKey} from "../lib/supabase-connection.mjs";
import {readAiKey} from "../lib/ai-credentials.mjs";
import {ownerPlan} from "../lib/owner-plan.mjs";
import { ownerLogin, ownerReferences, ownerSession, withOwnerSession, demoOwnerResponse } from "../lib/owner-login.mjs";
import { privacyEndpoint } from "../lib/privacy-access.mjs";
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
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const buildAsset=await serveBuildAsset(request,env);
    if(buildAsset)return buildAsset;
    const pathname = new URL(request.url).pathname;
    if (["/cost-to-grade","/cost-to-grade/"].includes(pathname)) return Response.redirect(new URL("/my-house/",request.url),301);
    if (["/settings/supabase","/api/supabase-settings"].includes(pathname)) return supabaseSettings(request,env);
    if (pathname === "/api/connections-status") {
      if(request.method!=="GET")return Response.json({error:"Use GET."},{status:405});
      const [ai,storage]=await Promise.all([readAiKey(env).then(Boolean).catch(()=>false),readSupabaseKey(env).then(Boolean).catch(()=>false)]);
      return Response.json({aiConfigured:ai,supabaseConfigured:storage,setupOwner:isConnectionOwner(request,env)},{headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
    }
    if (["/api/contractors","/api/home-manual","/api/rehab-cost-summary","/api/repair-photos","/api/owner-plan","/api/repair-records","/api/repair-records/quotes","/api/repair-costs","/api/repair-cost-summary"].includes(pathname)) {
      try { env=await supabaseEnvironment(env); } catch { return Response.json({error:"Storage connection is unavailable. Nothing has been changed."},{status:503}); }
    }
    if (pathname === "/api/owner-login") return ownerLogin(request,env);
    if (pathname === "/api/contractor-references") return ownerReferences(request,env);
    if (pathname.startsWith("/api/")) {
      try {
        const session = await ownerSession(request,env);
        if (session?.kind === "demo") { const response=demoOwnerResponse(request); if(response)return response; }
        request = await withOwnerSession(request,env,session);
      } catch { return Response.json({error:"Owner session is unavailable."},{status:503,headers:{"Cache-Control":"private, no-store"}}); }
    }
    if (["/api/owner-plan","/api/repair-records","/api/repair-records/quotes","/api/repair-costs","/api/repair-cost-summary"].includes(pathname)) {
      const data=supabaseData(env);
      if(!data)return Response.json({error:'Shared storage is unavailable. Your draft has not been changed.'},{status:503});
      if(pathname==='/api/owner-plan')return ownerPlan(request,env,data);
      if(pathname==='/api/repair-costs')return repairCosts(request,data);
      if(pathname==='/api/repair-cost-summary')return costResearchSummary(request,data);
      return repairRecords(request,env,data);
    }
    if (["/settings/ai", "/api/ai-settings"].includes(pathname)) return aiSettings(request, env);
    if (pathname === "/api/privacy-access") return privacyEndpoint(request, env);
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
    return preventStalePage(await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx)));
  },
};

export default worker;
