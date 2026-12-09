import { createFileRoute } from "@tanstack/react-router";
import { WorkListing } from "@/components/work-listing";
export const Route = createFileRoute("/active-projects")({
  head: () => ({ meta: [
    { title: "Active projects — CONNECT" },
    { name: "description", content: "Track the tasks, delivered work and approvals of your CONNECT projects in progress." },
    { property: "og:title", content: "Active projects — CONNECT" },
    { property: "og:description", content: "Track the tasks, delivered work and approvals of your CONNECT projects in progress." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <WorkListing view="active" />,
});
