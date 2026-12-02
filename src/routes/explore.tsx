import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/explore")({
  validateSearch: (s: Record<string, unknown>) => ({
    p: typeof s["p"] === "string" && s["p"].startsWith("/") ? s["p"] : "/freelancers",
  }),
  head: () => ({
    meta: [
      { title: "Explore — CONNECT" },
      { name: "description", content: "Browse freelancers, jobs and more on CONNECT." },
      { property: "og:title", content: "Explore — CONNECT" },
      { property: "og:description", content: "Browse freelancers, jobs and more on CONNECT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explore,
});

// Shows the rest of the prebuilt CONNECT site (public/connect.html) at the requested page.
function Explore() {
  const { p } = Route.useSearch();
  return <iframe key={p} src={`/connect.html?p=${encodeURIComponent(p)}`} title="CONNECT" className="fixed inset-0 h-full w-full border-0" />;
}
