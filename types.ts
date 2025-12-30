
export type RoomType = 'Bedroom' | 'Kitchen' | 'Living Room' | 'Bathroom' | 'Garage' | 'Dining Room' | 'Stairs' | 'Passage' | 'Verandah' | 'Patio' | 'Demarcation';
export type WallThickness = 'HalfBrick' | 'OneBrick';
export type BrickType = 'Common' | 'LoadBearing' | 'CementBlock';
export type AmenityType = 'Toilet' | 'Shower' | 'Bathtub' | 'Sink' | 'Stove' | 'Cabinet' | 'Bed' | 'Sofa' | 'TV';
export type OpeningType = 'Door' | 'Window';

export interface Opening {
  id: string;
  type: OpeningType;
  side: 0 | 1 | 2 | 3; // 0: top, 1: right, 2: bottom, 3: left
  position: number; // 0 to 1 along the side
  width: number;
  sillHeight?: number; // Distance from floor for windows
}

export interface Amenity {
  id: string;
  type: AmenityType;
  x: number; // relative to room top-left
  y: number; // relative to room top-left
  width: number;
  height: number;
  rotation: number;
}

export interface Room {
  id: string;
  type: RoomType;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  wallThickness: WallThickness;
  brickType: BrickType;
  doors: Opening[]; // We keep the name 'doors' in the interface for backward compatibility or rename it to 'openings'
  amenities: Amenity[];
}

export interface Wall {
  id: string;
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  thickness: number;
}

export interface DesignState {
  rooms: Room[];
  walls: Wall[];
  finishTier: 'Basic' | 'Standard' | 'Premium';
  region: string;
  wallHeight: number;
}

export interface BOQItem {
  id: string;
  section: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
  total: number;
}

export interface AISuggestion {
  category: string;
  suggestion: string;
  impact: string;
}
