import { createFileRoute } from "@tanstack/react-router";
import { WorkListing } from "@/components/work-listing";
export const Route = createFileRoute("/active-projects")({
  head: () => ({ meta: [
    { title: "Active projects — CONNECT" },
    { name: "description", content: "See CONNECT projects where the client has selected you." },
    { property: "og:title", content: "Active projects — CONNECT" },
    { property: "og:description", content: "See CONNECT projects where the client has selected you." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <WorkListing view="active" />,
});
