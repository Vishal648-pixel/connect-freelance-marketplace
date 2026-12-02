import type { WorkView } from "@/lib/account-experience";

export type SampleJob = {
  id: string; title: string; company: string; category: string; duration: string;
  description: string; skills: string[]; budget: number; budget_type: "Hourly" | "Fixed";
};

export const SAMPLE_JOBS: readonly SampleJob[] = [
  { id: "sample-landing", title: "Landing page for a fintech launch", company: "Northwind Pay", category: "Web Development", duration: "2 weeks", description: "Build a fast, responsive marketing landing page from our Figma designs, with a signup form and basic analytics.", skills: ["React", "Tailwind", "Figma"], budget: 1200, budget_type: "Fixed" },
  { id: "sample-mobile-ux", title: "Mobile app UX review", company: "FitTrack", category: "Design", duration: "1 week", description: "Audit our fitness app's onboarding and checkout flows and deliver clear, prioritised UX improvements.", skills: ["UX Research", "Mobile", "Prototyping"], budget: 45, budget_type: "Hourly" },
  { id: "sample-api-payments", title: "Payments API integration", company: "ShopLane", category: "Backend", duration: "3 weeks", description: "Connect our online store to a payment provider, handle webhooks and refunds, and write tests for the checkout.", skills: ["Node.js", "REST APIs", "Stripe"], budget: 2500, budget_type: "Fixed" },
  { id: "sample-dashboard", title: "Sales analytics dashboard", company: "Brightside Retail", category: "Data", duration: "1 month", description: "Design and build an internal dashboard showing daily sales, top products and regional trends.", skills: ["SQL", "Charts", "TypeScript"], budget: 60, budget_type: "Hourly" },
  { id: "sample-db-audit", title: "Database performance audit", company: "MedixCloud", category: "Backend", duration: "10 days", description: "Review our Postgres schema and slow queries, then recommend and apply indexing and query fixes.", skills: ["PostgreSQL", "Performance"], budget: 1800, budget_type: "Fixed" },
  { id: "sample-store", title: "Shopify store refresh", company: "Leaf & Clay", category: "E-commerce", duration: "2 weeks", description: "Refresh our handmade-goods store theme, improve product pages and speed up mobile loading.", skills: ["Shopify", "Liquid", "CSS"], budget: 35, budget_type: "Hourly" },
];

/** Sample posts appear only in the freelancer's Find Work list. */
export function sampleJobsFor(view: WorkView): readonly SampleJob[] {
  return view === "available" ? SAMPLE_JOBS : [];
}
