
import React, { useMemo } from 'react';
import { Room, DesignState, BOQItem } from '../types';
import { DEFAULT_RATES, TIERS, BRICK_RATES, WALL_MULTIPLIER, DOOR_RATE, WINDOW_RATE, AMENITY_CONFIG } from '../constants';

interface BOQEngineProps {
  state: DesignState;
}

export const BOQEngine: React.FC<BOQEngineProps> = ({ state }) => {
  // Area in square meters: (mm * mm) / 1,000,000
  const totalArea = useMemo(() => 
    state.rooms.reduce((acc, r) => acc + (r.width * r.height / 1000000), 0)
  , [state.rooms]);

  const boqData = useMemo(() => {
    const tierMultiplier = TIERS[state.finishTier];
    let totalBricks = 0;
    let brickCost = 0;
    let doorCount = 0;
    let windowCount = 0;
    let amenitiesTotal = 0;

    state.rooms.forEach((room, i) => {
      // Perimeter in mm
      const perimeter = (2 * (room.width + room.height));
      let effectivePerimeter = perimeter;

      state.rooms.forEach((other, j) => {
        if (i === j) return;
        const isXOverlap = Math.max(room.x, other.x) < Math.min(room.x + room.width, other.x + other.width);
        const isYAdjacent = Math.abs(room.y - (other.y + other.height)) < 10 || Math.abs(other.y - (room.y + room.height)) < 10;
        if (isXOverlap && isYAdjacent) {
          const overlapWidth = Math.min(room.x + room.width, other.x + other.width) - Math.max(room.x, other.x);
          effectivePerimeter -= (overlapWidth / 2);
        }
        const isYOverlap = Math.max(room.y, other.y) < Math.min(room.y + room.height, other.y + other.height);
        const isXAdjacent = Math.abs(room.x - (other.x + other.width)) < 10 || Math.abs(other.x - (room.x + room.width)) < 10;
        if (isYOverlap && isXAdjacent) {
          const overlapHeight = Math.min(room.y + room.height, other.y + other.height) - Math.max(room.y, other.y);
          effectivePerimeter -= (overlapHeight / 2);
        }
      });

      if (room.type === 'Demarcation') effectivePerimeter = 0;
      if (room.type === 'Verandah' || room.type === 'Patio') effectivePerimeter *= 0.4;

      // Wall Area in m2: (perimeter_mm * height_mm) / 1,000,000
      const wallArea = (effectivePerimeter * state.wallHeight) / 1000000;
      const bricks = wallArea * WALL_MULTIPLIER[room.wallThickness];
      
      totalBricks += bricks;
      brickCost += bricks * BRICK_RATES[room.brickType];
      
      room.doors.forEach(op => {
        if (op.type === 'Door') doorCount++;
        else windowCount++;
      });

      room.amenities.forEach(a => {
        amenitiesTotal += AMENITY_CONFIG[a.type].cost;
      });
    });

    const items: BOQItem[] = [
      {
        id: '1',
        section: 'Substructure',
        description: 'Earthworks & Foundation (Slab on Grade)',
        quantity: totalArea,
        unit: 'm²',
        rate: DEFAULT_RATES.Substructure,
        total: totalArea * DEFAULT_RATES.Substructure
      },
      {
        id: '2',
        section: 'Superstructure',
        description: `Material: Bricks & Blocks (${totalBricks.toFixed(0)} units)`,
        quantity: totalBricks,
        unit: 'ea',
        rate: brickCost / (totalBricks || 1),
        total: brickCost
      },
      {
        id: '3',
        section: 'Roofing',
        description: 'Timber Trusses and Sheeting',
        quantity: totalArea * 1.2,
        unit: 'm²',
        rate: DEFAULT_RATES.Roofing,
        total: totalArea * 1.2 * DEFAULT_RATES.Roofing
      },
      {
        id: '4',
        section: 'Doors',
        description: 'Timber/Steel External & Internal Doors',
        quantity: doorCount,
        unit: 'no',
        rate: DOOR_RATE,
        total: doorCount * DOOR_RATE
      },
      {
        id: '4b',
        section: 'Windows',
        description: 'Aluminum Frame Glazed Windows',
        quantity: windowCount,
        unit: 'no',
        rate: WINDOW_RATE,
        total: windowCount * WINDOW_RATE
      },
      {
        id: '5',
        section: 'Fitting & Fixtures',
        description: 'Sanitaryware & Cabinetry',
        quantity: state.rooms.reduce((acc, r) => acc + r.amenities.length, 0),
        unit: 'item',
        rate: amenitiesTotal / (state.rooms.reduce((acc, r) => acc + r.amenities.length, 0) || 1),
        total: amenitiesTotal
      },
      {
        id: '6',
        section: 'Finishes',
        description: `${state.finishTier} Grade Finishes`,
        quantity: totalArea,
        unit: 'm²',
        rate: DEFAULT_RATES.Finishes * tierMultiplier,
        total: totalArea * DEFAULT_RATES.Finishes * tierMultiplier
      }
    ];

    return items;
  }, [state, totalArea]);

  const grandTotal = boqData.reduce((acc, item) => acc + item.total, 0);

  return (
    <div className="p-4 bg-slate-800 rounded-lg overflow-hidden border border-slate-700 h-full flex flex-col shadow-inner">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <i className="fa-solid fa-calculator text-blue-400"></i>
            Costing Analysis
          </h2>
          <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mt-1">Granular Itemization (Metric)</p>
        </div>
        <div className="px-5 py-2 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg text-xl font-black shadow-lg">
          ${grandTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </div>
      </div>

      <div className="overflow-y-auto flex-grow pr-2">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-500 border-b border-slate-700/50">
            <tr>
              <th className="py-3 font-black text-[9px] uppercase tracking-widest">Description</th>
              <th className="py-3 font-black text-[9px] uppercase tracking-widest text-right">Qty</th>
              <th className="py-3 font-black text-[9px] uppercase tracking-widest text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/30">
            {boqData.map(item => (
              <tr key={item.id} className="hover:bg-slate-700/20 group transition-colors">
                <td className="py-4">
                  <div className="font-bold text-slate-200">{item.section}</div>
                  <div className="text-[10px] text-slate-500">{item.description}</div>
                </td>
                <td className="py-4 text-right text-slate-400 font-mono text-xs">{item.quantity.toLocaleString(undefined, { maximumFractionDigits: (item.unit === 'no' ? 0 : 1) })} {item.unit}</td>
                <td className="py-4 text-right font-black text-slate-200">${item.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
