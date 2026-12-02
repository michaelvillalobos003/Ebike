export type BikeCategory = 'E-Moto' | 'Moped-Style' | 'Fat Tire';

export type BuildCategory = BikeCategory | 'Custom';

export type NavView = 'dashboard' | 'showroom' | 'detail' | 'drag-strip' | 'garage';

export type SvgVariant = 'emoto' | 'moped' | 'fat-tire';

export type OwnershipStatus = 'Owned' | 'Dream Build';

export interface ModChecklist {
  battery72v: boolean;
  controller: boolean;
  wheelset2118: boolean;
  hydraulicBrakes: boolean;
  tunedSuspension: boolean;
}

export const MOD_CHECKLIST_ITEMS: { key: keyof ModChecklist; label: string }[] = [
  { key: 'battery72v', label: '72V Battery Upgrade' },
  { key: 'controller', label: 'Upgraded Controller' },
  { key: 'wheelset2118', label: '21/18 Moto Wheelset' },
  { key: 'hydraulicBrakes', label: 'Hydraulic Brakes' },
  { key: 'tunedSuspension', label: 'Tuned Suspension' },
];

export const EMPTY_MODS: ModChecklist = {
  battery72v: false,
  controller: false,
  wheelset2118: false,
  hydraulicBrakes: false,
  tunedSuspension: false,
};

export interface GarageBuild {
  id: string;
  userId: string;
  catalogBikeId: string;
  bikeName: string;
  category: BuildCategory;
  nickname: string;
  ownershipStatus: OwnershipStatus;
  topSpeedLabel: string;
  batterySpec: string;
  peakKw: number;
  rangeMiles: number;
  weightLbs: number;
  priceUsd: number;
  notes: string;
  mods: ModChecklist;
}

export interface CreateGarageBuildInput {
  catalogBikeId: string;
  bikeName: string;
  category: BuildCategory;
  nickname: string;
  ownershipStatus: OwnershipStatus;
  topSpeedLabel: string;
  batterySpec: string;
  peakKw: number;
  rangeMiles: number;
  weightLbs: number;
  priceUsd: number;
  notes: string;
}

export interface UpdateGarageBuildInput {
  nickname: string;
  ownershipStatus: OwnershipStatus;
  notes: string;
  mods: ModChecklist;
}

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
