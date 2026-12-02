import { createFileRoute } from "@tanstack/react-router";
import { WorkListing } from "@/components/work-listing";
export const Route = createFileRoute("/my-jobs")({
  head: () => ({ meta: [
    { title: "My jobs — CONNECT" },
    { name: "description", content: "Manage your posted CONNECT work and hiring progress." },
    { property: "og:title", content: "My jobs — CONNECT" },
    { property: "og:description", content: "Manage your posted CONNECT work and hiring progress." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <WorkListing view="posted" />,
});
