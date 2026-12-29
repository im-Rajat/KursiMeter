import type { CriterionDef, RoleCategory, TagDef, WhoIssue } from "./types";

export const APP_NAME = "KursiMeter";
export const APP_TAGLINE = "Public Report Card for Every Chair";
export const MIN_VOTES_FOR_RANKING = 5;
export const AUTO_HIDE_FLAG_THRESHOLD = 3;
export const BAYESIAN_MIN_VOTES_M = 8;
export const MAX_TAGS_PER_RATING = 3;
export const MAX_REVIEW_LENGTH = 300;
export const MAX_COMPARE_ITEMS = 3;

export const ROLE_META: Record<
  RoleCategory,
  {
    label: string;
    shortLabel: string;
    entityType: "elected" | "office";
    borderClass: string;
    badgeClass: string;
    avatarBgClass: string;
    accentHex: string;
  }
> = {
  MP: {
    label: "Member of Parliament (MP)",
    shortLabel: "MP",
    entityType: "elected",
    borderClass: "border-t-amber-500",
    badgeClass: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300",
    avatarBgClass: "bg-amber-500 text-white",
    accentHex: "#f59e0b",
  },
  MLA: {
    label: "MLA (Vidhan Sabha)",
    shortLabel: "MLA",
    entityType: "elected",
    borderClass: "border-t-indigo-500",
    badgeClass: "bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-300",
    avatarBgClass: "bg-indigo-600 text-white",
    accentHex: "#6366f1",
  },
  MLC: {
    label: "MLC (Vidhan Parishad)",
    shortLabel: "MLC",
    entityType: "elected",
    borderClass: "border-t-violet-500",
    badgeClass: "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-300",
    avatarBgClass: "bg-violet-600 text-white",
    accentHex: "#8b5cf6",
  },
  CORPORATOR: {
    label: "Municipal Corporator",
    shortLabel: "Corporator",
    entityType: "elected",
    borderClass: "border-t-blue-500",
    badgeClass: "bg-blue-100 text-blue-900 dark:bg-blue-500/20 dark:text-blue-300",
    avatarBgClass: "bg-blue-600 text-white",
    accentHex: "#3b82f6",
  },
  DM: {
    label: "DM / Collector",
    shortLabel: "DM / Collector",
    entityType: "office",
    borderClass: "border-t-teal-500",
    badgeClass: "bg-teal-100 text-teal-900 dark:bg-teal-500/20 dark:text-teal-300",
    avatarBgClass: "bg-teal-600 text-white",
    accentHex: "#14b8a6",
  },
  GST: {
    label: "GST / Tax Office",
    shortLabel: "GST Office",
    entityType: "office",
    borderClass: "border-t-cyan-500",
    badgeClass: "bg-cyan-100 text-cyan-900 dark:bg-cyan-500/20 dark:text-cyan-300",
    avatarBgClass: "bg-cyan-600 text-white",
    accentHex: "#06b6d4",
  },
  POLICE: {
    label: "Police / SP Office",
    shortLabel: "Police",
    entityType: "office",
    borderClass: "border-t-sky-500",
    badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-300",
    avatarBgClass: "bg-sky-600 text-white",
    accentHex: "#0ea5e9",
  },
  MUNICIPAL: {
    label: "Municipal Corp / Nagar Palika",
    shortLabel: "Municipal",
    entityType: "office",
    borderClass: "border-t-emerald-500",
    badgeClass: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300",
    avatarBgClass: "bg-emerald-600 text-white",
    accentHex: "#10b981",
  },
  OTHER: {
    label: "Other Public Office",
    shortLabel: "Public Office",
    entityType: "office",
    borderClass: "border-t-slate-500",
    badgeClass: "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-200",
    avatarBgClass: "bg-slate-600 text-white",
    accentHex: "#64748b",
  },
};

export const CRITERIA_BY_ROLE: Record<RoleCategory, CriterionDef[]> = {
  MP: [
    { key: "development", label: "Constituency Work", shortDesc: "Local projects, highways, railways & MPLADS execution" },
    { key: "parliament", label: "Parliamentary Voice", shortDesc: "Attendance, debates joined & questions raised" },
    { key: "availability", label: "Public Presence", shortDesc: "Regular constituency visits & accessibility" },
    { key: "integrity", label: "Transparency", shortDesc: "Openness on spending, replies & conduct" },
  ],
  MLA: [
    { key: "local_work", label: "Local Civic Work", shortDesc: "Neighborhood roads, drains, schools & clinics" },
    { key: "availability", label: "Ground Availability", shortDesc: "Easy to reach at constituency office" },
    { key: "grievance", label: "Grievance Resolution", shortDesc: "Follow-through on citizen complaints" },
    { key: "integrity", label: "Clean Governance", shortDesc: "Fairness & transparency in local work" },
  ],
  MLC: [
    { key: "local_work", label: "Local Civic Work", shortDesc: "Area improvements & public fund usage" },
    { key: "availability", label: "Accessibility", shortDesc: "Responsiveness to constituents" },
    { key: "grievance", label: "Grievance Resolution", shortDesc: "Action on submitted issues" },
    { key: "integrity", label: "Transparency", shortDesc: "Clear & fair public conduct" },
  ],
  CORPORATOR: [
    { key: "local_work", label: "Ward Upkeep", shortDesc: "Streets, lights, waste pickup & drains" },
    { key: "availability", label: "Accessibility", shortDesc: "Presence inside the ward" },
    { key: "grievance", label: "Complaint Speed", shortDesc: "How fast ward issues get fixed" },
    { key: "integrity", label: "Fairness", shortDesc: "Unbiased ward spending & conduct" },
  ],
  DM: [
    { key: "speed", label: "File & Service Speed", shortDesc: "Timeliness of orders, certificates & approvals" },
    { key: "red_tape", label: "Ease & Zero Red Tape", shortDesc: "Clear checklist without pointless runaround" },
    { key: "fairness", label: "Transparency & Fairness", shortDesc: "Predictable, harassment-free process" },
    { key: "conduct", label: "Jan Sunwai & Conduct", shortDesc: "Respectful desk staff & complaint hearings" },
  ],
  GST: [
    { key: "speed", label: "Processing Speed", shortDesc: "Registration, refunds & notice disposal time" },
    { key: "red_tape", label: "Ease & Zero Red Tape", shortDesc: "Clear guidance without repeated visits" },
    { key: "fairness", label: "Fairness & Integrity", shortDesc: "Objective compliance without harassment" },
    { key: "conduct", label: "Helpdesk Clarity", shortDesc: "Knowledgeable & cooperative officials" },
  ],
  POLICE: [
    { key: "speed", label: "Response Speed", shortDesc: "Promptness in emergencies & FIR intake" },
    { key: "red_tape", label: "Process Simplicity", shortDesc: "Clear status updates without runaround" },
    { key: "fairness", label: "Fair & Impartial", shortDesc: "Equal treatment regardless of influence" },
    { key: "conduct", label: "Citizen Conduct", shortDesc: "Respectful & safe public desk experience" },
  ],
  MUNICIPAL: [
    { key: "speed", label: "Service Speed", shortDesc: "Turnaround on water, roads, tax & permits" },
    { key: "red_tape", label: "Ease & Zero Red Tape", shortDesc: "Online tracking & clear procedures" },
    { key: "fairness", label: "Cleanliness & Fairness", shortDesc: "Consistent ward hygiene & transparent fees" },
    { key: "conduct", label: "Staff Helpfulness", shortDesc: "Responsive counter & complaint staff" },
  ],
  OTHER: [
    { key: "speed", label: "Service Speed", shortDesc: "Turnaround on routine public work" },
    { key: "red_tape", label: "Zero Red Tape", shortDesc: "Clear rules & minimal repeat visits" },
    { key: "fairness", label: "Transparency", shortDesc: "Fair, harassment-free handling" },
    { key: "conduct", label: "Staff Conduct", shortDesc: "Polite & helpful public interface" },
  ],
};

const BASE_OFFICE_TAGS: TagDef[] = [
  { label: "Fast File Clearance", sentiment: "positive" },
  { label: "Clean & Fair Process", sentiment: "positive" },
  { label: "Helpful Staff / Desk", sentiment: "positive" },
  { label: "Smooth Online Tracking", sentiment: "positive" },
  { label: "Unexplained File Delays", sentiment: "critical" },
  { label: "Endless Runaround / Red Tape", sentiment: "critical" },
  { label: "Unhelpful Staff", sentiment: "critical" },
  { label: "Repeated Visits Needed", sentiment: "critical" },
];

export const TAGS_BY_ROLE: Record<RoleCategory, TagDef[]> = {
  MP: [
    { label: "Major Infra Delivered", sentiment: "positive" },
    { label: "Active in Parliament", sentiment: "positive" },
    { label: "Regular Constituency Visits", sentiment: "positive" },
    { label: "Good MPLADS Usage", sentiment: "positive" },
    { label: "Strong Local Voice", sentiment: "positive" },
    { label: "Rarely Visits Constituency", sentiment: "critical" },
    { label: "Unfulfilled Promises", sentiment: "critical" },
    { label: "Low Parliamentary Voice", sentiment: "critical" },
    { label: "Stalled Major Projects", sentiment: "critical" },
    { label: "Hard to Meet", sentiment: "critical" },
  ],
  MLA: [
    { label: "Fixed Local Roads & Drains", sentiment: "positive" },
    { label: "Always Available Locally", sentiment: "positive" },
    { label: "Fast Crisis Support", sentiment: "positive" },
    { label: "Accessible Local Office", sentiment: "positive" },
    { label: "Delivered State Schemes", sentiment: "positive" },
    { label: "Poor Local Roads / Drainage", sentiment: "critical" },
    { label: "Only Seen During Elections", sentiment: "critical" },
    { label: "Ignored Citizen Complaints", sentiment: "critical" },
    { label: "Unequal / Biased Focus", sentiment: "critical" },
    { label: "Incomplete Local Works", sentiment: "critical" },
  ],
  MLC: [
    { label: "Active in Council", sentiment: "positive" },
    { label: "Accessible Local Office", sentiment: "positive" },
    { label: "Fast Crisis Support", sentiment: "positive" },
    { label: "Hard to Reach", sentiment: "critical" },
    { label: "Ignored Citizen Complaints", sentiment: "critical" },
    { label: "Incomplete Local Works", sentiment: "critical" },
  ],
  CORPORATOR: [
    { label: "Clean Ward Streets", sentiment: "positive" },
    { label: "Always Available Locally", sentiment: "positive" },
    { label: "Fixed Streetlights & Drains", sentiment: "positive" },
    { label: "Waterlogging & Garbage", sentiment: "critical" },
    { label: "Only Seen During Elections", sentiment: "critical" },
    { label: "Ignored Ward Complaints", sentiment: "critical" },
  ],
  DM: [
    { label: "Effective Jan Sunwai", sentiment: "positive" },
    ...BASE_OFFICE_TAGS,
    { label: "Slow Land / Revenue Work", sentiment: "critical" },
  ],
  GST: [
    { label: "Quick GST Registration / Refund", sentiment: "positive" },
    ...BASE_OFFICE_TAGS,
    { label: "Notice / Refund Backlog", sentiment: "critical" },
  ],
  POLICE: [
    { label: "Prompt FIR & Response", sentiment: "positive" },
    ...BASE_OFFICE_TAGS,
    { label: "FIR / Complaint Reluctance", sentiment: "critical" },
  ],
  MUNICIPAL: [
    { label: "Cleanliness & Civic Upkeep", sentiment: "positive" },
    ...BASE_OFFICE_TAGS,
    { label: "Waterlogging & Garbage Issues", sentiment: "critical" },
  ],
  OTHER: BASE_OFFICE_TAGS,
};

export const QUICK_TRY_PINS = [
  { pin: "110001", city: "New Delhi" },
  { pin: "302001", city: "Jaipur" },
  { pin: "500001", city: "Hyderabad" },
  { pin: "411001", city: "Pune" },
  { pin: "700001", city: "Kolkata" },
  { pin: "600001", city: "Chennai" },
];

export const RATING_STEPS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

export const WHO_ISSUES: WhoIssue[] = [
  {
    id: "roads-drains",
    label: "Broken Roads, Streetlights & Drains",
    icon: "Construction",
    primaryRole: "MUNICIPAL",
    primaryOffice: "Municipal Corporation / Nagar Palika (or Gram Panchayat)",
    secondaryLever: "Ward Corporator / MLA (for state PWD roads)",
    escalationChain: [
      "Ward Sanitary / JE Desk",
      "Assistant / Executive Engineer",
      "Municipal Commissioner",
      "State Urban Dev. Portal / CPGRAMS",
    ],
    whatYouCanDo:
      "File a geotagged complaint on your city's municipal app or helpline first. Do not confuse city potholes with your MP's role — MPs only handle national highways or MPLADS proposals.",
    portalHint: "Swachhata App / State CM Helpline",
  },
  {
    id: "garbage-water",
    label: "Garbage Pickup, Waterlogging & Water Supply",
    icon: "Droplets",
    primaryRole: "MUNICIPAL",
    primaryOffice: "Municipal Corporation / Jal Board",
    secondaryLever: "Ward Corporator",
    escalationChain: [
      "Ward Supervisor",
      "Zonal Officer",
      "Municipal Commissioner",
      "District Magistrate (if public health risk)",
    ],
    whatYouCanDo:
      "Log a complaint ticket with photo proof and keep the complaint number for escalation after 48–72 hours.",
    portalHint: "Local Municipal Portal / 1916 (where active)",
  },
  {
    id: "land-revenue",
    label: "Land Records, Mutation & Revenue Disputes",
    icon: "FileText",
    primaryRole: "DM",
    primaryOffice: "Tehsil / SDM / District Magistrate Office",
    secondaryLever: "District Jan Sunwai / State Revenue Board",
    escalationChain: [
      "Patwari / Lekhpal",
      "Revenue Inspector (Kanungo)",
      "Tehsildar",
      "SDM / SDO / RDO",
      "DM / District Collector",
      "Divisional Commissioner",
    ],
    whatYouCanDo:
      "Always submit written applications with a stamped receipt or online reference number. Attend weekly Jan Sunwai if stalled beyond statutory timelines.",
    portalHint: "State Bhulekh / e-District Portal",
  },
  {
    id: "certificates",
    label: "Caste, Income, Domicile & Birth Certificates",
    icon: "BadgeCheck",
    primaryRole: "DM",
    primaryOffice: "e-District / Tehsil / Municipal Registrar",
    secondaryLever: "Right to Public Services (RTPS) Appellate Authority",
    escalationChain: [
      "CSC / Online Portal Clerk",
      "Tehsildar / Registrar",
      "First Appellate Officer (SDM)",
      "Second Appellate Officer (DM / Collector)",
    ],
    whatYouCanDo:
      "Most states mandate delivery under RTPS laws in 7–30 days. File a First Appeal online immediately if the statutory deadline expires.",
    portalHint: "State e-District / ServicePlus Portal",
  },
  {
    id: "gst-tax",
    label: "GST Registration, Refunds & Notice Delays",
    icon: "ReceiptIndianRupee",
    primaryRole: "GST",
    primaryOffice: "State / Central GST Ward & Commissionerate Office",
    secondaryLever: "GST Grievance Redressal Committee / CPGRAMS",
    escalationChain: [
      "Range / Ward GST Officer",
      "Assistant / Deputy Commissioner",
      "Additional / Joint Commissioner",
      "Principal Commissioner",
      "CBIC / State Grievance Portal",
    ],
    whatYouCanDo:
      "Note your ARN (Application Reference Number). If no query or approval arrives inside statutory days, file a written grievance quoting the ARN on the GST portal.",
    portalHint: "selfservice.gstsystem.in",
  },
  {
    id: "police-fir",
    label: "FIR Refusal, Safety & Police Conduct",
    icon: "ShieldAlert",
    primaryRole: "POLICE",
    primaryOffice: "Local Police Station (SHO) / SP Office",
    secondaryLever: "Superintendent of Police (written complaint) / Judicial Magistrate",
    escalationChain: [
      "Police Station (SHO)",
      "Circle Officer / ACP / DSP",
      "SP / DCP / Commissioner of Police",
      "IG / DGP & State Police Complaints Authority",
    ],
    whatYouCanDo:
      "If a station refuses to register a cognizable FIR, send a written complaint by registered post to the SP/Commissioner (under BNSS Section 173(4)) or approach a Judicial Magistrate.",
    portalHint: "Dial 112 (Emergency) / cybercrime.gov.in",
  },
  {
    id: "national-infra",
    label: "Highways, Railways & Central Schemes",
    icon: "Landmark",
    primaryRole: "MP",
    primaryOffice: "Lok Sabha MP Office & Central Ministry Nodal Officer",
    secondaryLever: "District Development Coordination (DISHA) Committee",
    escalationChain: [
      "District Nodal Officer",
      "Local MP Office / DISHA Committee",
      "Central Ministry Public Grievance Cell",
      "CPGRAMS (pgportal.gov.in)",
    ],
    whatYouCanDo:
      "For NHAI, railways, passports, post offices, or central funds, your MP and CPGRAMS are the right constitutional levers — not your ward corporator.",
    portalHint: "pgportal.gov.in",
  },
  {
    id: "state-schemes",
    label: "State Schools, PHCs, Ration (PDS) & Welfare",
    icon: "Building2",
    primaryRole: "MLA",
    primaryOffice: "Block / District Department Officer & Local MLA Office",
    secondaryLever: "District Collector / State CM Helpline",
    escalationChain: [
      "Block Development / Supply Officer",
      "District Officer (DSO / CMO / DEO)",
      "Local MLA Grievance Desk",
      "DM / Collector & State Helpline",
    ],
    whatYouCanDo:
      "Use the district department helpline first, then submit the reference ID to your MLA office or state grievance portal for escalation.",
    portalHint: "State Jan Sunwai / CM Helpline",
  },
];

export const REPORT_REASONS = [
  { value: "spam", label: "Spam / Bot / Coordinated brigading" },
  { value: "doxxing", label: "Personal phone, address, Aadhaar or doxxing" },
  { value: "abuse", label: "Abusive language, slurs or harassment" },
  { value: "defamation", label: "Unverified criminal / bribery accusation as fact" },
  { value: "wrong_office", label: "Wrong office / unrelated national politics" },
] as const;

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", native: "English", live: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", live: false },
  { code: "bn", name: "Bengali", native: "বাংলা", live: false },
  { code: "te", name: "Telugu", native: "తెలుగు", live: false },
  { code: "mr", name: "Marathi", native: "मराठी", live: false },
  { code: "ta", name: "Tamil", native: "தமிழ்", live: false },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", live: false },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", live: false },
  { code: "ml", name: "Malayalam", native: "മലയാളം", live: false },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", live: false },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", live: false },
  { code: "ur", name: "Urdu", native: "اردو", live: false },
];
