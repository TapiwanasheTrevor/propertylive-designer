
import React from 'react';
import { RoomType, BrickType, WallThickness, AmenityType } from './types';

export const ROOM_COLORS: Record<RoomType, string> = {
  'Bedroom': '#3b82f6',
  'Kitchen': '#ef4444',
  'Living Room': '#10b981',
  'Bathroom': '#06b6d4',
  'Garage': '#6366f1',
  'Dining Room': '#f59e0b',
  'Stairs': '#8b5cf6',
  'Passage': '#94a3b8',
  'Verandah': '#fbbf24',
  'Patio': '#4ade80',
  'Demarcation': '#e2e8f0',
};

// Real-world dimensions in millimeters (mm)
export const AMENITY_CONFIG: Record<AmenityType, { width: number; height: number; cost: number; icon: string }> = {
  'Toilet': { width: 450, height: 700, cost: 180, icon: 'fa-toilet' },
  'Shower': { width: 900, height: 900, cost: 450, icon: 'fa-shower' },
  'Bathtub': { width: 800, height: 1700, cost: 850, icon: 'fa-bath' },
  'Sink': { width: 500, height: 400, cost: 120, icon: 'fa-sink' },
  'Stove': { width: 600, height: 600, cost: 600, icon: 'fa-fire-burner' },
  'Cabinet': { width: 1200, height: 600, cost: 300, icon: 'fa-box-archive' },
  'Bed': { width: 1600, height: 2000, cost: 500, icon: 'fa-bed' },
  'Sofa': { width: 2200, height: 900, cost: 700, icon: 'fa-couch' },
  'TV': { width: 1200, height: 100, cost: 400, icon: 'fa-tv' },
};

export const BRICK_RATES: Record<BrickType, number> = {
  'Common': 0.8, // per brick
  'LoadBearing': 1.2,
  'CementBlock': 2.5
};

export const WALL_MULTIPLIER: Record<WallThickness, number> = {
  'HalfBrick': 55, // approx bricks per m2
  'OneBrick': 110
};

export const DOOR_RATE = 250; 
export const WINDOW_RATE = 180;

// Standard architectural grid size in mm
export const GRID_SIZE = 100; 

export const DEFAULT_RATES = {
  'Substructure': 150, // per m2
  'Superstructure_Base': 15, // labor per m2
  'Roofing': 80,
  'Finishes': 100,
  'Plumbing': 45,
  'Electrical': 35
};

export const TIERS = {
  'Basic': 1.0,
  'Standard': 1.3,
  'Premium': 1.8
};
