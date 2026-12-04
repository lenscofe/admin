import type { components, paths } from "./schema";

/** Friendly aliases for the generated API contract types (src/api/schema.d.ts). */
type Schemas = components["schemas"];

export type StaffUser = Schemas["StaffUser"];
export type Dashboard = Schemas["Dashboard"];
export type OrderStatus = Schemas["OrderStatus"];
export type Fulfillment = Schemas["Fulfillment"];
export type Channel = Schemas["Channel"];
export type AdminOrderListItem = Schemas["AdminOrderListItem"];
export type AdminOrderDetail = Schemas["AdminOrderDetail"];
export type BulkRequest = Schemas["BulkRequest"];
export type BulkStatus = Schemas["BulkStatus"];
export type Roast = Schemas["Roast"];
export type AdminProduct = Schemas["AdminProduct"];
export type AdminVariant = Schemas["AdminVariant"];
export type ProductDetails = Schemas["ProductDetails"];
export type SectionType = Schemas["SectionType"];
export type SectionTypeInfo = Schemas["SectionTypeInfo"];
export type DraftSection = Schemas["DraftSection"];
export type SectionDetail = Schemas["SectionDetail"];
export type AdminPage = Schemas["AdminPage"];
export type ShopSettings = Schemas["ShopSettings"];
export type UploadTicket = Schemas["UploadTicket"];

/** Order list filter: an order status, every open order, or everything. */
export type OrderFilter = "open" | "all" | OrderStatus;

/** Body of POST /v1/admin/products and PUT /v1/admin/products/{id}. */
export type ProductInput = NonNullable<
  paths["/v1/admin/products"]["post"]["requestBody"]
>["content"]["application/json"];

/** Body of PUT /v1/admin/pages/{slug}. */
export type PageInput = NonNullable<
  paths["/v1/admin/pages/{slug}"]["put"]["requestBody"]
>["content"]["application/json"];

export type UploadFolder = "products" | "site";
