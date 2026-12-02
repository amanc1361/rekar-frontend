import Link from "next/link";
import {TenantModulePageContainer} from "@/components/layout";
import {storefrontTemplatesAction,storefrontMediaAction} from "@/features/shop/actions";
import {DesignStudio} from "@/features/shop/DesignStudio";
import {designPreviewAction} from "@/features/shop/design-actions";
import type {TemplatePackage} from "@/features/shopfront/templates";
import preset from "@/features/shopfront/design/ghaderzadeh.json";
export const metadata={title:"استودیوی طراحی فروشگاه",robots:{index:false,follow:false}};
export default async function DesignPage({params,searchParams}:{params:Promise<{tenantId:string}>;searchParams:Promise<{template?:string}>}){
 const {tenantId}=await params;const query=await searchParams;
 const templates=await storefrontTemplatesAction(tenantId);
 if(templates.status==="error")return <TenantModulePageContainer><p role="alert">{templates.message}</p></TenantModulePageContainer>;
 const selected=query.template ? templates.data.find(t=>t.id===query.template) : templates.data.find(t=>t.owned && t.package.key===preset.key);
 const initial:TemplatePackage=selected ? {...selected.package,schema_version:2,key:selected.owned ? selected.package.key : `custom-${selected.package.key}`,name:selected.owned ? selected.package.name : `${selected.package.name} اختصاصی`,version:selected.owned ? selected.package.version+1 : 1,sections:selected.package.sections.map(s=>selected.package.schema_version===2 ? {...s} : {...s,id:`section-${s.id}`,kind:s.id as import("@/features/shopfront/design/DesignSystem").SectionKind})} : structuredClone(preset) as TemplatePackage;
 const media=await storefrontMediaAction(tenantId);
 const preview=await designPreviewAction(tenantId,initial);
 return <TenantModulePageContainer><Link href={`/tenants/${tenantId}/storefront`} className="mb-6 inline-block underline">تنظیمات فروشگاه و تاریخچه قالب‌ها</Link><DesignStudio tenantId={tenantId} initial={initial} initialMedia={media.status==="success" ? media.data : []} initialData={preview.status==="success" ? preview.data : undefined} initialError={preview.status==="error" ? preview.message : undefined}/></TenantModulePageContainer>;
}
