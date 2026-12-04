export type TestimonialCategory = "ALL" | "REMOTE_TECH" | "AGENCIES" | "FREELANCERS";

export interface IndianExchangeEvent {
  id: string;
  name: string;
  initials: string;
  city: string;
  stateCode: string;
  workType: string;
  category: Exclude<TestimonialCategory, "ALL">;
  usdAmount: string;
  inrNet: string;
  lockedRate: string;
  bankRail: string;
  settledIn: string;
  utrMask: string;
}

export interface IndianTestimonial {
  id: string;
  name: string;
  initials: string;
  role: string;
  city: string;
  category: Exclude<TestimonialCategory, "ALL">;
  rating: number;
  exchangedSummary: string;
  bankRail: string;
  quote: string;
}

export const TESTIMONIAL_CATEGORIES: ReadonlyArray<{
  key: TestimonialCategory;
  label: string;
}> = [
  { key: "ALL", label: "All Indian Users" },
  { key: "REMOTE_TECH", label: "Remote Engineers" },
  { key: "FREELANCERS", label: "Freelancers" },
  { key: "AGENCIES", label: "Agencies & SaaS" },
];

export const INDIAN_CORRIDOR_HIGHLIGHTS: ReadonlyArray<{
  label: string;
  value: string;
}> = [
  { label: "Indian Cities Covered", value: "28+ Hubs" },
  { label: "Payout Rails Supported", value: "IMPS · NEFT · RTGS" },
  { label: "Verified Customer Rating", value: "4.9 / 5.0" },
];

export const INDIAN_EXCHANGE_TICKER: ReadonlyArray<IndianExchangeEvent> = [
  {
    id: "ex-blr-01",
    name: "Rohan Deshmukh",
    initials: "RD",
    city: "Bengaluru",
    stateCode: "KA",
    workType: "Remote Staff Engineer",
    category: "REMOTE_TECH",
    usdAmount: "$4,200",
    inrNet: "₹3,63,200",
    lockedRate: "₹86.50",
    bankRail: "HDFC · IMPS",
    settledIn: "Settled in 19 min",
    utrMask: "UTR 4338••••9104",
  },
  {
    id: "ex-bom-02",
    name: "Ananya Krishnan",
    initials: "AK",
    city: "Mumbai",
    stateCode: "MH",
    workType: "Product Design Consultant",
    category: "FREELANCERS",
    usdAmount: "$1,850",
    inrNet: "₹1,59,925",
    lockedRate: "₹86.50",
    bankRail: "ICICI · NEFT",
    settledIn: "Settled in 26 min",
    utrMask: "UTR 4338••••2841",
  },
  {
    id: "ex-cok-03",
    name: "Vikramaditya Nair",
    initials: "VN",
    city: "Kochi",
    stateCode: "KL",
    workType: "SaaS Studio Founder",
    category: "AGENCIES",
    usdAmount: "$7,500",
    inrNet: "₹6,48,650",
    lockedRate: "₹86.50",
    bankRail: "Axis · RTGS",
    settledIn: "Settled in 32 min",
    utrMask: "UTR 4338••••6619",
  },
  {
    id: "ex-ggn-04",
    name: "Priya Sharma",
    initials: "PS",
    city: "Gurugram",
    stateCode: "HR",
    workType: "Cloud Security Architect",
    category: "REMOTE_TECH",
    usdAmount: "$2,600",
    inrNet: "₹2,24,800",
    lockedRate: "₹86.50",
    bankRail: "Kotak · IMPS",
    settledIn: "Settled in 16 min",
    utrMask: "UTR 4338••••5032",
  },
  {
    id: "ex-maa-05",
    name: "Karthik Subramanian",
    initials: "KS",
    city: "Chennai",
    stateCode: "TN",
    workType: "B2B SaaS Exporter",
    category: "AGENCIES",
    usdAmount: "$3,400",
    inrNet: "₹2,94,000",
    lockedRate: "₹86.50",
    bankRail: "HDFC · NEFT",
    settledIn: "Settled in 22 min",
    utrMask: "UTR 4338••••1187",
  },
  {
    id: "ex-amd-06",
    name: "Meera Patel",
    initials: "MP",
    city: "Ahmedabad",
    stateCode: "GJ",
    workType: "Performance Marketer",
    category: "FREELANCERS",
    usdAmount: "$1,250",
    inrNet: "₹1,08,025",
    lockedRate: "₹86.50",
    bankRail: "IDFC First · IMPS",
    settledIn: "Settled in 14 min",
    utrMask: "UTR 4338••••7490",
  },
  {
    id: "ex-hyd-07",
    name: "Siddharth Reddy",
    initials: "SR",
    city: "Hyderabad",
    stateCode: "TS",
    workType: "AI Systems Engineer",
    category: "REMOTE_TECH",
    usdAmount: "$3,100",
    inrNet: "₹2,68,050",
    lockedRate: "₹86.50",
    bankRail: "SBI · IMPS",
    settledIn: "Settled in 21 min",
    utrMask: "UTR 4338••••3905",
  },
  {
    id: "ex-pnq-08",
    name: "Sneha Kulkarni",
    initials: "SK",
    city: "Pune",
    stateCode: "MH",
    workType: "Webflow Agency Lead",
    category: "AGENCIES",
    usdAmount: "$2,250",
    inrNet: "₹1,94,525",
    lockedRate: "₹86.50",
    bankRail: "ICICI · IMPS",
    settledIn: "Settled in 18 min",
    utrMask: "UTR 4338••••8326",
  },
];

export const INDIAN_TESTIMONIALS: ReadonlyArray<IndianTestimonial> = [
  {
    id: "tm-rohan",
    name: "Rohan Deshmukh",
    initials: "RD",
    role: "Principal Product Engineer",
    city: "Bengaluru, Karnataka",
    category: "REMOTE_TECH",
    rating: 5,
    exchangedSummary: "$4,200 USD → ₹3,63,200 INR",
    bankRail: "HDFC · IMPS",
    quote:
      "The calculator showed the exact INR before I even logged in. My locked rate stayed untouched during verification and HDFC IMPS credited cleanly with a downloadable receipt.",
  },
  {
    id: "tm-ananya",
    name: "Ananya Krishnan",
    initials: "AK",
    role: "Independent UX Consultant",
    city: "Mumbai, Maharashtra",
    category: "FREELANCERS",
    rating: 5,
    exchangedSummary: "$1,850 USD → ₹1,59,925 INR",
    bankRail: "ICICI · NEFT",
    quote:
      "No hidden forex spread or last-minute deductions. Watching every status move from USD Proof Submitted to INR Payout Sent inside my dashboard feels genuinely bank-grade.",
  },
  {
    id: "tm-vikramaditya",
    name: "Vikramaditya Nair",
    initials: "VN",
    role: "Founder, Malabar Dev Studio",
    city: "Kochi, Kerala",
    category: "AGENCIES",
    rating: 5,
    exchangedSummary: "$7,500 USD → ₹6,48,650 INR",
    bankRail: "Axis · RTGS",
    quote:
      "We settle monthly US retainers for an eight-person engineering studio. Immutable quote locking plus per-transfer audit receipts saved our finance team hours during reconciliation.",
  },
  {
    id: "tm-priya",
    name: "Priya Sharma",
    initials: "PS",
    role: "Remote Cloud Security Lead",
    city: "Gurugram, Haryana",
    category: "REMOTE_TECH",
    rating: 5,
    exchangedSummary: "$2,600 USD → ₹2,24,800 INR",
    bankRail: "Kotak · IMPS",
    quote:
      "Traditional wire desks kept me guessing the final rupee credit. With Exchora, my Kotak beneficiary setup was verified once and every repeat USD exchange now takes under a minute.",
  },
  {
    id: "tm-karthik",
    name: "Karthik Subramanian",
    initials: "KS",
    role: "SaaS Founder & Exporter",
    city: "Chennai, Tamil Nadu",
    category: "AGENCIES",
    rating: 5,
    exchangedSummary: "$3,400 USD → ₹2,94,000 INR",
    bankRail: "HDFC · NEFT",
    quote:
      "Transparent fixed fees and independent payment verification give real peace of mind. Our CA loves the clean transaction timeline and printable settlement slips.",
  },
  {
    id: "tm-meera",
    name: "Meera Patel",
    initials: "MP",
    role: "Growth & Performance Strategist",
    city: "Ahmedabad, Gujarat",
    category: "FREELANCERS",
    rating: 5,
    exchangedSummary: "$1,250 USD → ₹1,08,025 INR",
    bankRail: "IDFC First · IMPS",
    quote:
      "Submitted my US client payment reference after lunch and tracked verification straight to my IDFC First account. Smooth mobile experience without clutter.",
  },
];

