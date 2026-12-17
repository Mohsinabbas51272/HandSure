export const COUNTRY_CITIES: Record<string, string[]> = {
  Pakistan: ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"],
  UAE: ["Dubai", "Abu Dhabi"],
  "Saudi Arabia": ["Riyadh"],
  Qatar: ["Doha"],
  UK: ["London"],
  Canada: ["Toronto"],
  USA: ["New York"],
  Malaysia: ["Kuala Lumpur"],
};

export const COUNTRIES = Object.keys(COUNTRY_CITIES);

export const PAKISTAN_CITIES = COUNTRY_CITIES.Pakistan;

export const INTERNATIONAL_CITIES = Object.entries(COUNTRY_CITIES)
  .filter(([country]) => country !== "Pakistan")
  .flatMap(([, cities]) => cities);

export function getCountryForCity(city: string): string {
  for (const [country, cities] of Object.entries(COUNTRY_CITIES)) {
    if (cities.includes(city)) return country;
  }
  return "Pakistan";
}

export function getProximityBadge(distanceKm: number): {
  label: "Near" | "Medium" | "Far";
  className: string;
} {
  if (distanceKm <= 2.5) {
    return {
      label: "Near",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (distanceKm <= 5) {
    return {
      label: "Medium",
      className: "bg-sky-50 text-sky-700 border-sky-200",
    };
  }
  return {
    label: "Far",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  };
}
