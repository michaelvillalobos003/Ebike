export type BikeCategory = 'E-Moto' | 'Moped-Style' | 'Fat Tire';

export type NavView = 'dashboard' | 'showroom' | 'detail' | 'drag-strip' | 'garage';

export type SvgVariant = 'emoto' | 'moped' | 'fat-tire';

export interface Bike {
  id: string;
  name: string;
  brand: string;
  category: BikeCategory;
  topSpeedMph: number;
  topSpeedLabel: string;
  batterySpec: string;
  voltage: number;
  ampHours: number;
  peakKw: number;
  rangeMiles: number;
  weightLbs: number;
  priceUsd: number;
  rating: number;
  ratingCount: number;
  imageSrc?: string;
  svgVariant: SvgVariant;
  drivetrain: string;
  suspension: string;
  summary: string;
}
