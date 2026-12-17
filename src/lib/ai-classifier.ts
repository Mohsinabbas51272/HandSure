export interface ComplaintClassification {
  category:
    | "Pricing Dispute"
    | "No-Show / Late"
    | "Poor Work Quality"
    | "Safety / Damage"
    | "Behavior / Conduct"
    | "Billing / Refund";
  severity: "Low" | "Medium" | "High" | "Critical";
  confidence: number;
  suggestedAction: string;
  routedTeam: "Support L1" | "Dispute Resolution" | "Trust & Safety" | "Finance";
  keywords: string[];
  modelUsed: string;
}

interface Rule {
  category: ComplaintClassification["category"];
  routedTeam: ComplaintClassification["routedTeam"];
  keywords: string[];
  baseSeverity: ComplaintClassification["severity"];
  suggestedAction: string;
}

const RULES: Rule[] = [
  {
    category: "Safety / Damage",
    routedTeam: "Trust & Safety",
    keywords: [
      "spark",
      "fire",
      "shock",
      "burn",
      "short circuit",
      "broken",
      "damage",
      "damaged",
      "leak",
      "flood",
      "unsafe",
      "hazard",
      "gas leak",
      "blast",
      "hurt",
      "injury",
      "stolen",
      "theft",
    ],
    baseSeverity: "Critical",
    suggestedAction:
      "Immediately pause technician assignments, contact customer within 15 mins, and initiate Trust & Safety inspection + damage coverage review.",
  },
  {
    category: "Behavior / Conduct",
    routedTeam: "Trust & Safety",
    keywords: [
      "rude",
      "misbehave",
      "misbehaved",
      "abusive",
      "harass",
      "threat",
      "yelled",
      "shouted",
      "disrespect",
      "unprofessional",
      "badtameez",
      "argument",
    ],
    baseSeverity: "High",
    suggestedAction:
      "Flag technician profile for conduct review, issue formal warning or temporary suspension, and assign a senior verified replacement.",
  },
  {
    category: "Pricing Dispute",
    routedTeam: "Dispute Resolution",
    keywords: [
      "overcharge",
      "overcharged",
      "extra money",
      "estimate",
      "quoted",
      "double",
      "expensive",
      "scam",
      "hidden fee",
      "zyada",
      "paise",
      "charge",
      "price",
      "rate",
    ],
    baseSeverity: "High",
    suggestedAction:
      "Compare final invoice against pre-booking estimate range; refund any unauthorized excess and lock technician's upfront pricing.",
  },
  {
    category: "No-Show / Late",
    routedTeam: "Support L1",
    keywords: [
      "late",
      "no show",
      "no-show",
      "didn't arrive",
      "did not come",
      "never came",
      "cancelled",
      "canceled",
      "waiting",
      "hours",
      "nahi aya",
      "delay",
      "delayed",
      "absent",
    ],
    baseSeverity: "Medium",
    suggestedAction:
      "Offer instant priority re-dispatch with a nearby Pro/Elite technician and waive the visit fee for the inconvenience.",
  },
  {
    category: "Poor Work Quality",
    routedTeam: "Dispute Resolution",
    keywords: [
      "still not",
      "not cooling",
      "not working",
      "same problem",
      "again",
      "incomplete",
      "half done",
      "messy",
      "sloppy",
      "kharab",
      "leaking again",
      "poor",
      "quality",
      "fix",
    ],
    baseSeverity: "Medium",
    suggestedAction:
      "Trigger 7-day HandSure Workmanship Warranty: schedule free re-visit by same or higher-rated technician.",
  },
  {
    category: "Billing / Refund",
    routedTeam: "Finance",
    keywords: [
      "refund",
      "payment",
      "easypaisa",
      "jazzcash",
      "card",
      "deducted",
      "invoice",
      "receipt",
      "wallet",
      "payout",
      "transaction",
    ],
    baseSeverity: "Medium",
    suggestedAction:
      "Verify transaction ID in payment ledger and process automated refund within 24–48 hours.",
  },
];

const SEVERITY_BOOST_WORDS = [
  "urgent",
  "emergency",
  "immediately",
  "dangerous",
  "children",
  "elderly",
  "fraud",
  "police",
  "critical",
  "worst",
];

export function classifyComplaint(description: string): ComplaintClassification {
  const lower = description.toLowerCase();

  let bestRule = RULES[4]; // default Poor Work Quality
  let bestMatches: string[] = [];

  for (const rule of RULES) {
    const matches = rule.keywords.filter((kw) => lower.includes(kw));
    if (matches.length > bestMatches.length) {
      bestMatches = matches;
      bestRule = rule;
    }
  }

  let severity = bestRule.baseSeverity;
  const boostMatches = SEVERITY_BOOST_WORDS.filter((w) => lower.includes(w));

  if (boostMatches.length >= 1) {
    if (severity === "Medium") severity = "High";
    else if (severity === "High") severity = "Critical";
  }

  if (bestMatches.length === 0) {
    severity = boostMatches.length > 0 ? "High" : "Low";
  }

  const totalSignals = bestMatches.length + boostMatches.length;
  const confidence = Math.min(0.98, Number((0.76 + totalSignals * 0.05).toFixed(2)));

  return {
    category: bestRule.category,
    severity,
    confidence,
    suggestedAction: bestRule.suggestedAction,
    routedTeam: bestRule.routedTeam,
    keywords: Array.from(new Set([...bestMatches, ...boostMatches])).slice(0, 6),
    modelUsed: "HandSure-Triage-NLP-v1",
  };
}
