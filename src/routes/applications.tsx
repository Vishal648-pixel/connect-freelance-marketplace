import { createFileRoute } from "@tanstack/react-router";
import { WorkListing } from "@/components/work-listing";
export const Route = createFileRoute("/applications")({
  head: () => ({ meta: [
    { title: "My applications — CONNECT" },
    { name: "description", content: "Track your CONNECT job applications and client decisions." },
    { property: "og:title", content: "My applications — CONNECT" },
    { property: "og:description", content: "Track your CONNECT job applications and client decisions." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <WorkListing view="applications" />,
});
