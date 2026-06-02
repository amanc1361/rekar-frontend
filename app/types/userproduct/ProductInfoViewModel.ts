// اگر ProductViewModel از قبل داری، همین را ایمپورت کن:

import { ProductViewModel } from "../product/product";


export type ProductShop = {
  id: number;
  userId: number;
  finalPrice: string;        // backend: decimal => FE: string
  defaultImageUrl?: string | null;
  /** Full URLs of all gallery images (from CDN). */
  images?: string[];
  shopCity?: string | null;
  shopPhone1?: string | null;
  shopPhone2?: string | null;
  shopPhone3?: string | null;
  shopName?: string | null;
  isLiked: boolean;
  likesCount: number;
  updatedAt: string;
  /** @deprecated Use `images.length`. Kept for backward compatibility. */
  imagesCount?: number;
};

export type ProductInfoViewModel = {
  shopProducts: ProductShop[];
  productInfo: ProductViewModel;
};
