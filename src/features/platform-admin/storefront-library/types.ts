export type CatalogStatus = 'draft' | 'published' | 'archived';

export type CatalogPackage = {
  schema_version: number;
  key: string;
  name: string;
  description?: string;
  version: number;
  [key: string]: unknown;
};

export type CatalogItem = {
  id: string;
  status: CatalogStatus;
  category: string;
  tags: string[];
  preview_image_url: string;
  gallery_image_urls: string[];
  release_notes: string;
  min_engine_version: number;
  max_engine_version?: number;
  required_module_keys: string[];
  required_by?: string[];
  featured: boolean;
  protected?: boolean;
  has_draft: boolean;
  published_at?: string;
  package: CatalogPackage;
  published_package?: CatalogPackage;
};

export type StorefrontCatalog = {
  templates: CatalogItem[];
  modules: CatalogItem[];
};

export type CatalogVersion = {
  id: string;
  revision: number;
  published_at: string;
  release_notes: string;
  min_engine_version: number;
  max_engine_version?: number;
  required_module_keys: string[];
  package: CatalogPackage;
};

export type CatalogInput = {
  package: Record<string, unknown>;
  category: string;
  tags: string[];
  preview_image_url: string;
  gallery_image_urls: string[];
  release_notes: string;
  min_engine_version: number;
  max_engine_version?: number;
  required_module_keys: string[];
  featured: boolean;
};
