import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import PanelLayout, { Splash } from "./pages/panel-layout";
import RouteError from "./pages/route-error";

/** Route-level code splitting: each page loads on first visit. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    path: "/login",
    lazy: page(() => import("./pages/login")),
    HydrateFallback: Splash,
    ErrorBoundary: RouteError,
  },
  {
    path: "/",
    Component: PanelLayout,
    HydrateFallback: Splash,
    ErrorBoundary: RouteError,
    children: [
      { index: true, lazy: page(() => import("./pages/orders")) },
      { path: "orders/:id", lazy: page(() => import("./pages/order-detail")) },
      { path: "products", lazy: page(() => import("./pages/products")) },
      {
        path: "products/new",
        lazy: async () => ({ Component: (await import("./pages/product-edit")).NewProductPage }),
      },
      { path: "products/:id", lazy: page(() => import("./pages/product-edit")) },
      { path: "website", lazy: page(() => import("./pages/website")) },
      { path: "website/footer", lazy: page(() => import("./pages/website-footer")) },
      { path: "website/:id", lazy: page(() => import("./pages/section-edit")) },
      { path: "bulk", lazy: page(() => import("./pages/bulk")) },
      { path: "settings", lazy: page(() => import("./pages/settings")) },
      { path: "*", lazy: page(() => import("./pages/not-found")) },
    ],
  },
]);
