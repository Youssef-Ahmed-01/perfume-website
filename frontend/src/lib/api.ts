export type Variant = { id:number; sku:string; size_ml:number; price:string; compare_at_price:string|null; stock:number; in_stock:boolean; active:boolean };
export type Review = { id:number; rating:number; title:string; body:string; customer_name:string; created_at:string };
export type Product = { id:number; name:string; slug:string; inspired_by:string; quote:string; description:string; notes_top:string; notes_heart:string; notes_base:string; scent_family:string; scent_family_label:string; gender:string; gender_label:string; collection_slugs:string[]; image_url:string; image_notes_url:string; image_box_url:string; active:boolean; is_test:boolean; variants:Variant[]; approved_reviews:Review[] };
export type BundleItem = { variant_id:number; product_name:string; product_slug:string; sku:string; size_ml:number; unit_price:string; quantity:number };
export type Bundle = { id:number; name:string; slug:string; description:string; price:string; image_url:string; active:boolean; is_test:boolean; items:BundleItem[]; components_total:string; saving:string; available_quantity:number };
export type Offer = { id:number; name:string; offer_type:string; buy_quantity:number; get_quantity:number; percent:string; scope:string; product_ids:number[]; active:boolean; priority:number };
export type Settings = { delivery_fee:string; free_delivery_threshold:string; delivery_estimate:string; contact_email:string; contact_phone:string; whatsapp:string; instagram:string; announcement:string; card_payment_enabled:boolean };
export type Paged<T> = { count:number; next:string|null; previous:string|null; results:T[] };
export type Quote = { items:{type:string;id:number;name:string;quantity:number;unit_price:string;line_total:string}[]; subtotal_before_offers:string; offer_discount:string; offer_breakdown:{offer:string;discount:string}[]; hints:{offer:string;add_more:number;message:string}[]; subtotal_after_offers:string; delivery_fee:string; free_delivery_threshold:string; amount_to_free_delivery:string; total:string; currency:string };

export function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  if (typeof window !== "undefined") {
    try {
      const u = new URL(env);
      // On a phone via LAN/Tailscale, "localhost" would mean the phone itself.
      if (u.hostname === "localhost" || u.hostname === "127.0.0.1") {
        u.hostname = window.location.hostname;
      }
      return u.toString().replace(/\/$/, "");
    } catch { return env.replace(/\/$/, ""); }
  }
  return env.replace(/\/$/, "");
}

export async function api<T>(path:string, init?:RequestInit):Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, { ...init, headers:{ "Content-Type":"application/json", ...(init?.headers||{}) }, cache:"no-store" });
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error((data as any)?.detail || `Request failed (${res.status})`);
  return data as T;
}

export const egp = (v:string|number) => `${Number(v).toLocaleString("en-EG",{maximumFractionDigits:Number(v)%1?2:0})} EGP`;

export const FAMILIES: Record<string,{label:string;bg:string;deep:string;text:string}> = {
  fresh:{label:"Fresh",bg:"#DCE5D8",deep:"#7D9471",text:"#33402C"},
  floral:{label:"Floral",bg:"#EFD9D7",deep:"#C08A8A",text:"#5A3333"},
  woody_oud:{label:"Woody / Oud",bg:"#E3D2BC",deep:"#6B4A2F",text:"#3E2A1A"},
  warm_sweet:{label:"Warm & Sweet",bg:"#F0DEC2",deep:"#C08A3E",text:"#5C3D14"},
  musk_clean:{label:"Musk / Clean",bg:"#ECE7DC",deep:"#A79C8A",text:"#4A4438"},
  spice:{label:"Spice",bg:"#EAD3B8",deep:"#A66A35",text:"#553311"},
  night:{label:"For the Night",bg:"#DDD2E4",deep:"#5C4470",text:"#372547"},
};
export const family = (key:string) => FAMILIES[key] || FAMILIES.musk_clean;

export function offerForProduct(p:Product, offers:Offer[]): Offer|undefined {
  return offers.find(o => o.scope==="all" || (o.scope==="only_selected" && o.product_ids.includes(p.id)) || (o.scope==="all_except_selected" && !o.product_ids.includes(p.id)));
}
export function offerLabel(o:Offer): string {
  if (o.offer_type==="buy_x_get_y") return `Buy ${o.buy_quantity} Get ${o.get_quantity}`;
  if (o.offer_type==="percent_at_qty") return `${Number(o.percent)}% off at ${o.buy_quantity}`;
  return `${Number(o.percent)}% off`;
}
export const GOVERNORATES = ["Cairo","Giza","Alexandria","Dakahlia","Red Sea","Beheira","Fayoum","Gharbia","Ismailia","Menofia","Minya","Qalyubia","New Valley","Suez","Aswan","Assiut","Beni Suef","Port Said","Damietta","Sharkia","South Sinai","Kafr El Sheikh","Matrouh","Luxor","Qena","North Sinai","Sohag"];
export function validEgyptianPhone(raw:string): boolean {
  let d = raw.replace(/[\s\-()]/g,"");
  if (d.startsWith("+20")) d = "0"+d.slice(3);
  else if (d.startsWith("0020")) d = "0"+d.slice(4);
  else if (d.startsWith("20") && d.length===12) d = "0"+d.slice(2);
  return /^01[0125]\d{8}$/.test(d);
}
