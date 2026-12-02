"use server";
import {apiAuthed} from "@/lib/auth/session";
import {getErrorMessage} from "@/lib/api";
import type {TemplatePackage} from "@/features/shopfront/templates";
import type {DesignPreviewData} from "./DesignStudio";
export async function designPreviewAction(tenantId:string,template:TemplatePackage,productId?:string){
 try{return {status:"success" as const,data:await apiAuthed<DesignPreviewData>("/shop/design-preview",{tenantId,method:"POST",body:{template,...(productId ? {product_id:productId} : {})}})};}
 catch(error){return {status:"error" as const,message:getErrorMessage(error)};}
}
