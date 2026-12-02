"use client";
import {DesignProducts,type DesignProduct} from "./DesignSystem";
import {useFavorites} from "../favorites";
export function DesignProductCards({sub,base,products,variant,card}:{sub:string;base:string;products:DesignProduct[];variant:string;card?:string}){
 const favorites=useFavorites(sub);
 return <DesignProducts products={products} base={base} variant={variant} card={card} accessory={product=>{
 const active=favorites.products.some(p=>p.id===product.id);
 return <button type="button" className="ds-favorite" aria-label={`${active ? "حذف از" : "افزودن به"} علاقه‌مندی‌ها: ${product.title}`} aria-pressed={active} onClick={()=>favorites.toggle({is_featured:false,variants:1,short_desc:"",...product})}>{active ? "♥" : "♡"}</button>;
 }}/>;
}
