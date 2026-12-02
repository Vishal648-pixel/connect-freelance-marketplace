import { createFileRoute } from "@tanstack/react-router";
import { WorkListing } from "@/components/work-listing";

export const Route = createFileRoute("/jobs")({
  head: () => ({ meta: [
    { title: "Find Work — CONNECT" },
    { name: "description", content: "Browse open jobs on CONNECT and apply with your resume." },
    { property: "og:title", content: "Find Work — CONNECT" },
    { property: "og:description", content: "Apply for freelance work with your resume. Work starts when the client selects you." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <WorkListing />,
});
