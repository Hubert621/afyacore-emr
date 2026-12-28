import type { AvpuScore } from './types';

export interface News2Input {
  respRate: number;
  spo2: number;
  supplementalO2: boolean;
  tempC: number;
  systolicBp: number;
  heartRate: number;
  avpu: AvpuScore;
}

export function calculateNews2(v: News2Input): number {
  let score = 0;

  // Respiration Rate
  if (v.respRate <= 8 || v.respRate >= 25) score += 3;
  else if (v.respRate >= 21) score += 2;
  else if (v.respRate <= 11) score += 1;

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

  // Consciousness (AVPU / ACVPU)
  if (v.avpu !== 'A') score += 3;

  // Temperature (°C)
  if (v.tempC <= 35.0) score += 3;
  else if (v.tempC >= 39.1) score += 2;
  else if (v.tempC <= 36.0 || v.tempC >= 38.1) score += 1;

  return score;
}

export function getNews2RiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (score >= 7) return 'HIGH';
  if (score >= 5) return 'MEDIUM';
  return 'LOW';
}