export type TimelinePoint = {
  dates: string;
  role: string;
  org: string;
  detail?: string;
};

/** SPEC.md §5 — 8 points, chronological. */
export const timeline: TimelinePoint[] = [
  {
    dates: "Nov 2024 – Mar 2025",
    role: "Team Leader & UI/UX Designer",
    org: "Innovation Prototype",
    detail: "Top 50 of 500+ teams.",
  },
  {
    dates: "Jan 2025 – Jan 2026",
    role: "Vice Head of Internal Division",
    org: "Student Government Association (SGA)",
  },
  {
    dates: "Mar 2025 – Nov 2026",
    role: "Class Facilitator",
    org: "Cakrawala University",
    detail: "100+ sessions facilitated.",
  },
  {
    dates: "Aug 2025 – Nov 2026",
    role: "Field Education Consultant",
    org: "Dibimbing",
  },
  {
    dates: "Sep 2025 – Jan 2026",
    role: "Educational Content Staff",
    org: "Dibimbing",
  },
  {
    dates: "Nov 2025 – Mar 2026",
    role: "UI/UX Designer",
    org: "TWM (PT Zafens Cipta)",
  },
  {
    dates: "Mar – Aug 2026",
    role: "Software Engineer",
    org: "TWM (PT Zafens Cipta)",
    detail: "Shipped 2 internal products.",
  },
  {
    dates: "Apr 2026",
    role: "AI Data Annotation & Voice Recording PIC",
    org: "Freelance (Papan Ketik)",
  },
];
