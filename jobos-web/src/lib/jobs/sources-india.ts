// India job source registry — ONLY verified working public ATS boards
// DO NOT add boards by guessing company name → board ID mapping
// Each source must be manually verified to return live jobs from public endpoint

export interface CompanySource {
  company: string;
  provider: "greenhouse" | "lever" | "ashby" | "smartrecruiters";
  board: string;
  country: "India" | "Global";
  enabled: boolean;
  notes?: string;
}

// VERIFIED working sources only - tested against real public endpoints
export const INDIA_SOURCES: CompanySource[] = [
  { company: "ServiceNow", provider: "smartrecruiters", board: "ServiceNow", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/ServiceNow — public India list and full detail/apply URLs verified 2026-10-27; 70 active source listings. Engineering, sales and operations. Release is not original publication." },
  { company: "NielsenIQ", provider: "smartrecruiters", board: "nielseniq", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/nielseniq — public India list and full detail/apply URLs verified 2026-10-27; 61 active source listings. Analytics, consumer research, finance and operations; includes Vadodara. Release is not original publication." },
  { company: "Freshworks", provider: "smartrecruiters", board: "Freshworks", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/Freshworks — public India list and full detail/apply URLs verified 2026-10-27; 34 active source listings. Sales, support, engineering and account management. Release is not original publication." },
  { company: "Sopra Steria", provider: "smartrecruiters", board: "SopraSteria1", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/SopraSteria1/soprasteria-in — public India list and full detail/apply URLs verified 2026-10-27; 63 active source listings. Consulting, technology and enterprise systems. Release is not original publication." },
  { company: "Ramboll", provider: "smartrecruiters", board: "Ramboll3", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/ramboll3 — public India list and full detail/apply URLs verified 2026-10-27; 104 active source listings across multiple pages. Engineering, infrastructure, energy and environmental work. Release is not original publication." },
  { company: "Syngenta Group", provider: "smartrecruiters", board: "SyngentaGroup", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/SyngentaGroup/india — public India list and full detail/apply URLs verified 2026-10-27; 30 active source listings. Agriculture, science, finance and operations. Release is not original publication." },
  { company: "Turner & Townsend", provider: "smartrecruiters", board: "TurnerTownsend", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/TurnerTownsend — public India list and full detail/apply URLs verified 2026-10-27; 151 active source listings across multiple pages. Construction, civil engineering and project management; includes Jaipur and Ahmedabad. Release is not original publication." },
  { company: "Dr Reddy's Laboratories", provider: "smartrecruiters", board: "DrReddysLaboratoriesLimited", country: "India", enabled: true, notes: "https://careers.smartrecruiters.com/DrReddysLaboratoriesLimited — public India list and full detail/apply URLs verified 2026-10-27; 45 active source listings. Pharma, laboratory, quality, manufacturing and sales; includes Baddi and Pydibimavaram. Release is not original publication." },
  { company: "Sika", provider: "smartrecruiters", board: "SikaAG", country: "India", enabled: true, notes: "Official SmartRecruiters listings and public India API verified 2026-10-27: 55 source-listed roles, including Kolkata, Durgapur, Surat, Rajkot, Jhagadia, Gandhidham and Guwahati. Source release is not original publication." },
  { company: "METRO/MAKRO", provider: "smartrecruiters", board: "METROMAKRO", country: "India", enabled: true, notes: "Employer SmartRecruiters board and public India API verified 2026-10-27: 55 source-listed roles, primarily Pune; finance, operations and technology." },
  { company: "SGS", provider: "smartrecruiters", board: "SGS", country: "India", enabled: true, notes: "Public India feed verified 2026-10-26 from employer ATS listings; testing, inspection, certification, finance and operations." },
  { company: "Eurofins", provider: "smartrecruiters", board: "Eurofins", country: "India", enabled: true, notes: "Public India feed verified 2026-10-26 from employer ATS listings; laboratory, life sciences, quality, software and support, including Tiruppur." },
  { company: "Bosch Group", provider: "smartrecruiters", board: "BoschGroup", country: "India", enabled: true, notes: "Public India postings and individual apply links verified 2026-10-26; official Bosch SmartRecruiters career board. Release dates may represent republication." },
  { company: "Accor", provider: "smartrecruiters", board: "AccorHotel", country: "India", enabled: true, notes: "Public India postings and individual apply links verified 2026-10-26; hospitality, operations and sales. Release dates may represent republication." },
  // Board linked directly by https://razorpay.com/careers/; public API checked 2026-10-26.
  { company: "Razorpay", provider: "greenhouse", board: "razorpaysoftwareprivatelimited", country: "India", enabled: true, notes: "Official careers link and public GET verified; publication dates supplied. Includes some overseas roles, filtered by candidate location." },
  { company: "Arcana Analytics", provider: "greenhouse", board: "arcanaanalytics", country: "India", enabled: true, notes: "Public employer feed verified 2026-11-18; data, portfolio and finance roles in Bengaluru and Coimbatore." },
  { company: "WPP Media", provider: "greenhouse", board: "wppmedia", country: "Global", enabled: true, notes: "Public employer feed verified 2026-11-18; includes media, analytics and operations roles across India." },
  { company: "Fam", provider: "lever", board: "fampay", country: "India", enabled: true, notes: "Public employer feed verified 2026-11-18; includes data analysis and internships in Bengaluru." },
  { company: "CertifyOS", provider: "ashby", board: "certifyos", country: "Global", enabled: true, notes: "Public employer feed verified 2026-11-18; includes India operations roles." },
  { company: "Glomo", provider: "ashby", board: "glomo", country: "India", enabled: true, notes: "Public employer feed verified 2026-11-18; includes finance and payment operations roles in Bengaluru." },
  // These are the ONLY verified working boards from the previous implementation
  // Palantir Lever board - confirmed working
  { company: "Palantir", provider: "lever", board: "palantir", country: "Global", enabled: false, notes: "Public feed verified 2026-10-26 but no India listings found. Excluded from default India synchronization; adapter retained for explicitly configured sources." },
  // Ashby demo board - confirmed working
  { company: "Ashby", provider: "ashby", board: "ashby", country: "Global", enabled: false, notes: "Public feed verified 2026-10-26 but no India listings found. Excluded from default India synchronization; adapter retained for explicitly configured sources." },
  
  // NOTE: All other Indian company boards were UNVERIFIED GUESSES and have been removed
  // To add a new source:
  // 1. Manually test the public endpoint (e.g., https://boards-api.greenhouse.io/v1/boards/BOARDID)
  // 2. Confirm it returns jobs with valid data
  // 3. Add it here with enabled: true
  // 4. Test in production before committing
];

// Location normalization for India with strict foreign location exclusion
export function normalizeIndiaLocation(location: string): {
  normalized: string;
  isIndia: boolean;
  isForeignOnly: boolean;
  city?: string;
  remote?: boolean;
} {
  
  // HARD exclusion: Foreign-only locations (EU, EMEA, US states, UAE, etc.)
  const foreignPatterns = [
    /\b(european union|emea|europe only|eu only)\b/i,
    /\b(united states|usa|us only|california|new york|texas|washington|oregon|massachusetts|florida)\b/i,
    /\b(united kingdom|uk|london|england|scotland)\b/i,
    /\b(united arab emirates|uae|dubai|abu dhabi)\b/i,
    /\b(singapore|hong kong|china|japan|korea|australia|canada|germany|france|netherlands|sweden)\b/i,
  ];
  const isForeignOnly = foreignPatterns.some(pattern => pattern.test(location)) && !/\bindia\b/i.test(location);
  
  // Check if it's India-related
  const isIndia = /\b(india|indian|bharat|bangalore|bengaluru|mumbai|delhi|ncr|gurgaon|gurugram|hyderabad|pune|chennai|kolkata|noida|ahmedabad|jaipur|kochi|cochin|chandigarh|indore|lucknow|bhubaneswar|trivandrum|thiruvananthapuram|vizag|visakhapatnam|coimbatore|mysore|mysuru|vadodara|surat|nagpur|bhopal|patna|ranchi)\b/i.test(location);
  
  // Check remote - but only if not explicitly foreign-only
  const remote = /\b(remote|work from home|wfh|anywhere)\b/i.test(location);
  
  // Normalize common city name variants
  let normalized = location;
  if (/bangalore/i.test(location)) normalized = normalized.replace(/bangalore/i, "Bengaluru");
  if (/bombay/i.test(location)) normalized = normalized.replace(/bombay/i, "Mumbai");
  if (/gurgaon/i.test(location)) normalized = normalized.replace(/gurgaon/i, "Gurugram");
  if (/calcutta/i.test(location)) normalized = normalized.replace(/calcutta/i, "Kolkata");
  if (/madras/i.test(location)) normalized = normalized.replace(/madras/i, "Chennai");
  
  // Extract city
  const cities = ["Bengaluru", "Mumbai", "Delhi", "Gurugram", "Hyderabad", "Pune", "Chennai", "Kolkata", "Noida", "Ahmedabad", "Jaipur", "Kochi", "Chandigarh"];
  const city = cities.find(c => new RegExp(c, "i").test(normalized));
  
  return { normalized, isIndia, isForeignOnly, city, remote };
}

// Indian city options for search UI
export const INDIAN_CITIES = [
  "Bengaluru",
  "Mumbai", 
  "Delhi NCR",
  "Gurugram",
  "Noida",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Kochi",
  "Chandigarh",
  "Indore",
  "Lucknow",
  "Bhubaneswar",
  "Remote - India",
  "Pan India",
];
