export interface News2Input {
  rr: number;
  spo2: number;
  supplementalO2: boolean;
  systolicBp: number;
  heartRate: number;
  avpu: 'A' | 'C' | 'V' | 'P' | 'U';
  tempC: number;
}

export function calculateNews2(v: News2Input): number {
  let score = 0;

  // Respiration Rate
  if (v.rr <= 8 || v.rr >= 25) score += 3;
  else if (v.rr >= 21) score += 2;
  else if (v.rr <= 11) score += 1;

  // SpO2 (Scale 1)
  if (v.spo2 <= 91) score += 3;
  else if (v.spo2 <= 93) score += 2;
  else if (v.spo2 <= 95) score += 1;

  // Air or Oxygen
  if (v.supplementalO2) score += 2;

  // Systolic BP
  if (v.systolicBp <= 90 || v.systolicBp >= 220) score += 3;
  else if (v.systolicBp <= 100) score += 2;
  else if (v.systolicBp <= 110) score += 1;

  // Heart Rate / Pulse
  if (v.heartRate <= 40 || v.heartRate >= 131) score += 3;
  else if (v.heartRate >= 111) score += 2;
  else if (v.heartRate <= 50 || v.heartRate >= 91) score += 1;

  // Consciousness (ACVPU)
  if (v.avpu !== 'A') score += 3;

  // Temperature (°C)
  if (v.tempC <= 35.0) score += 3;
  else if (v.tempC >= 39.1) score += 2;
  else if (v.tempC <= 36.0 || v.tempC >= 38.1) score += 1;

  return score;
}

export function getNews2RiskLevel(score: number): {
  label: string;
  color: 'critical' | 'warning' | 'success';
} {
  if (score >= 7) return { label: 'HIGH (Critical)', color: 'critical' };
  if (score >= 5) return { label: 'MEDIUM (Urgent)', color: 'warning' };
  return { label: 'LOW (Routine)', color: 'success' };
}