import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Footer } from "../components/layout/Footer";
import { CookiesBanner } from "../components/layout/CookiesBanner";
import { UnifiedChatButton } from "../components/layout/UnifiedChatButton";
import { BackToTop } from "../components/layout/BackToTop";
import { ToastContainer } from "../components/ui/Toast";
import { AuthProvider } from "@/domains/auth";
import { OrganizationSessionProvider } from "@/domains/b2b/organization-session";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Lo multimédia - Vente de matériel électronique et multimédia" },
      { name: "description", content: "Lo multimédia - Vente de matériel électronique et multimédia" },
      { name: "author", content: "Lo multimédia" },
      { property: "og:title", content: "Lo multimédia - Vente de matériel électronique et multimédia" },
      { property: "og:description", content: "Lo multimédia - Vente de matériel électronique et multimédia" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:wght@600;700;800&display=swap",
      },
      { rel: "icon", href: "/logos/logo.png", type: "image/png" },
      {
        rel: "stylesheet",
        href: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" style={{ height: "100%" }}>
      <head>
        <HeadContent />
      </head>
      <body style={{ minHeight: "100%", display: "flex", flexDirection: "column" }}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [mockReady, setMockReady] = useState(() => !import.meta.env.DEV);
  // Le back-office a son propre habillage : ni pied de page, ni bandeau cookies,
  // ni bulle de discussion — ces éléments s'adressent aux visiteurs de la boutique.
  const estAdmin = useRouterState({
    select: (state) => state.location.pathname.startsWith("/admin"),
  });

  useEffect(() => {
    if (typeof window !== "undefined" && import.meta.env.DEV) {
      void import("../mocks/browser")
        .then(({ worker }) =>
          worker.start({
            onUnhandledRequest: "bypass",
          }),
        )
        .then(() => setMockReady(true));
    }
  }, []);

  if (!mockReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OrganizationSessionProvider>
          <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
            <div style={{ flex: 1 }}>
              <Outlet />
            </div>
            {!estAdmin && <Footer />}
            {!estAdmin && <CookiesBanner />}
            {!estAdmin && <UnifiedChatButton />}
            {!estAdmin && <BackToTop />}
            <ToastContainer />
          </div>
        </OrganizationSessionProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
