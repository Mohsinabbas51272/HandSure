import type { ServiceCategory, UrgencyLevel } from "./types";

export interface ServiceOption {
  name: string;
  baseMin: number;
  baseMax: number;
  durationHours: number;
}

export const SERVICE_CATALOG: Record<ServiceCategory, ServiceOption[]> = {
  "AC Technician": [
    { name: "AC Not Cooling / Gas Refill", baseMin: 2500, baseMax: 5500, durationHours: 1.5 },
    { name: "Split AC Master Service & Wash", baseMin: 1800, baseMax: 2800, durationHours: 1.5 },
    { name: "AC Installation / Uninstallation", baseMin: 3500, baseMax: 6500, durationHours: 2.5 },
    { name: "Inverter PCB / Compressor Check", baseMin: 1500, baseMax: 4500, durationHours: 1.5 },
  ],
  Electrician: [
    { name: "Breaker Trip / Short Circuit Fix", baseMin: 1000, baseMax: 2500, durationHours: 1 },
    { name: "UPS / Inverter Wiring & Setup", baseMin: 2000, baseMax: 4500, durationHours: 2 },
    { name: "Ceiling Fan / Light Installation", baseMin: 800, baseMax: 1800, durationHours: 1 },
    { name: "Full Room Socket & Switchboard", baseMin: 1500, baseMax: 3500, durationHours: 2 },
  ],
  Plumber: [
    { name: "Pipe Leakage / Tap Replacement", baseMin: 800, baseMax: 2000, durationHours: 1 },
    { name: "Water Motor / Pump Repair", baseMin: 1500, baseMax: 3800, durationHours: 1.5 },
    { name: "Geyser Installation & Thermostat", baseMin: 1800, baseMax: 3500, durationHours: 1.5 },
    { name: "Drain Unblocking & Sewer Line", baseMin: 1200, baseMax: 3000, durationHours: 1.5 },
  ],
  Carpenter: [
    { name: "Door Lock / Hinge Alignment", baseMin: 900, baseMax: 2200, durationHours: 1 },
    { name: "Wardrobe / Kitchen Cabinet Repair", baseMin: 1500, baseMax: 4000, durationHours: 2 },
    { name: "Bed / Sofa Frame Reinforcement", baseMin: 1400, baseMax: 3200, durationHours: 1.5 },
    { name: "Custom Shelving & Wall Mounts", baseMin: 1200, baseMax: 2800, durationHours: 1.5 },
  ],
  "Appliance Repair": [
    { name: "Refrigerator Cooling / Relay Fix", baseMin: 1500, baseMax: 4200, durationHours: 1.5 },
    { name: "Washing Machine Spin / Drain Fix", baseMin: 1200, baseMax: 3500, durationHours: 1.5 },
    { name: "Microwave / Oven Diagnostics", baseMin: 1000, baseMax: 2800, durationHours: 1 },
  ],
  Painter: [
    { name: "Single Room Repaint (Labor)", baseMin: 4000, baseMax: 8500, durationHours: 6 },
    { name: "Dampness / Seepage Wall Treatment", baseMin: 2500, baseMax: 6000, durationHours: 3 },
    { name: "Door / Grill Enamel Polish", baseMin: 1800, baseMax: 4000, durationHours: 2.5 },
  ],
};

export interface PriceEstimate {
  visitFee: number;
  serviceMin: number;
  serviceMax: number;
  urgencySurcharge: number;
  estimatedMin: number;
  estimatedMax: number;
  suggestedFinal: number;
  commissionAmount: number;
  technicianPayout: number;
}

export function calculatePriceEstimate(params: {
  category: ServiceCategory;
  serviceType: string;
  urgency: UrgencyLevel;
  baseVisitFee: number;
  commissionRate: number;
}): PriceEstimate {
  const options = SERVICE_CATALOG[params.category] ?? [];
  const matched = options.find((o) => o.name === params.serviceType) ?? options[0];

  const serviceMin = matched ? matched.baseMin : 1200;
  const serviceMax = matched ? matched.baseMax : 3000;
  const urgencySurcharge =
    params.urgency === "Emergency" ? 1000 : params.urgency === "Same-Day" ? 400 : 0;

  const estimatedMin = params.baseVisitFee + serviceMin + urgencySurcharge;
  const estimatedMax = params.baseVisitFee + serviceMax + urgencySurcharge;
  const suggestedFinal = Math.round((estimatedMin + estimatedMax) / 2 / 50) * 50;
  const commissionAmount = Math.round(suggestedFinal * params.commissionRate);
  const technicianPayout = suggestedFinal - commissionAmount;

  return {
    visitFee: params.baseVisitFee,
    serviceMin,
    serviceMax,
    urgencySurcharge,
    estimatedMin,
    estimatedMax,
    suggestedFinal,
    commissionAmount,
    technicianPayout,
  };
}
