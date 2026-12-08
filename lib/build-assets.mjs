/** The deployed Worker must resolve framework chunks through the asset binding. */
export async function serveBuildAsset(request,env){
 const path=new URL(request.url).pathname;
 if(!path.startsWith('/_next/static/')||!['GET','HEAD'].includes(request.method))return null;
 if(!env?.ASSETS?.fetch)return null;
 const response=await env.ASSETS.fetch(request);
 if(response.status!==404)return response;
 // Missing chunks can belong to a tab open during a deployment. Never cache that miss.
 const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
export function preventStalePage(response){
 if(!/text\/(html|x-component)/i.test(response.headers.get('Content-Type')||''))return response;
 const headers=new Headers(response.headers);headers.set('Cache-Control','private, no-store');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
