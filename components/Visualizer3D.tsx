
import React, { useState, useRef } from 'react';
import { DesignState, Room, Opening } from '../types';
import { AMENITY_CONFIG } from '../constants';

interface Visualizer3DProps {
  state: DesignState;
}

// 1mm = 0.05 world units. So 1000mm = 50 units.
const WORLD_SCALE = 0.05;

export const Visualizer3D: React.FC<Visualizer3DProps> = ({ state }) => {
  const [rotation, setRotation] = useState({ x: 60, z: -30 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.8);
  const [isNavigating, setIsNavigating] = useState<'orbit' | 'pan' | null>(null);
  const lastMousePos = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    if (e.button === 0 && !e.shiftKey) setIsNavigating('orbit');
    else if (e.button === 2 || (e.button === 0 && e.shiftKey)) setIsNavigating('pan');
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isNavigating) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    lastMousePos.current = { x: e.clientX, y: e.clientY };

    if (isNavigating === 'orbit') {
      setRotation(prev => ({ 
        x: Math.max(5, Math.min(85, prev.x - dy * 0.5)), 
        z: prev.z - dx * 0.5 
      }));
    } else if (isNavigating === 'pan') {
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    }
  };

  const wallH = state.wallHeight * WORLD_SCALE;
  const doorHeadH = 2100 * WORLD_SCALE;

  const renderWallWithOpenings = (room: Room, side: 0 | 1 | 2 | 3) => {
    if (room.type === 'Demarcation') return null;
    
    const isOutdoor = room.type === 'Verandah' || room.type === 'Patio';
    const effectiveWallH = isOutdoor ? wallH * 0.35 : wallH;

    const isHorizontal = side === 0 || side === 2;
    const roomDim = isHorizontal ? room.width : room.height;
    const openings = room.doors.filter(d => d.side === side).sort((a, b) => a.position - b.position);
    
    const baseColor = room.color;
    const brightness = {
      0: 'brightness(0.85)',
      1: 'brightness(0.65)',
      2: 'brightness(0.75)',
      3: 'brightness(0.95)',
    }[side];

    const commonStyle: React.CSSProperties = {
      position: 'absolute',
      backgroundColor: baseColor,
      filter: brightness,
      border: '0.5px solid rgba(255,255,255,0.25)',
      backfaceVisibility: 'visible',
      transformStyle: 'preserve-3d',
    };

    const getBaseWallTransform = (): React.CSSProperties => {
      const rw = room.width * WORLD_SCALE;
      const rh = room.height * WORLD_SCALE;
      switch (side) {
        case 0: return { bottom: '100%', left: 0, width: rw, height: effectiveWallH, transform: 'rotateX(-90deg)', transformOrigin: 'bottom' };
        case 1: return { top: 0, left: '100%', width: effectiveWallH, height: rh, transform: 'rotateY(-90deg)', transformOrigin: 'left' };
        case 2: return { top: '100%', left: 0, width: rw, height: effectiveWallH, transform: 'rotateX(90deg)', transformOrigin: 'top' };
        case 3: return { top: 0, right: '100%', width: effectiveWallH, height: rh, transform: 'rotateY(90deg)', transformOrigin: 'right' };
      }
    };

    const containerStyle = getBaseWallTransform();

    const renderSegment = (key: string, pos: number, size: number, type: 'full' | 'sill' | 'lintel', h?: number, sillH?: number) => {
      const segmentSize = size * WORLD_SCALE;
      const segmentPos = pos * WORLD_SCALE;
      if (segmentSize <= 0) return null;
      
      const segmentStyle: React.CSSProperties = { ...commonStyle, position: 'absolute' };
      
      let top = 0;
      let height = h || effectiveWallH;
      
      if (type === 'sill') {
        height = sillH || 0;
        top = 0; 
      } else if (type === 'lintel') {
        height = Math.max(0, effectiveWallH - doorHeadH);
        top = doorHeadH;
      }

      if (isHorizontal) {
        segmentStyle.left = segmentPos;
        segmentStyle.width = segmentSize;
        segmentStyle.bottom = top;
        segmentStyle.height = height;
      } else {
        segmentStyle.top = segmentPos;
        segmentStyle.height = segmentSize;
        if (side === 1) { // East
          segmentStyle.left = top;
          segmentStyle.width = height;
        } else { // West
          segmentStyle.right = top;
          segmentStyle.width = height;
        }
      }
      return <div key={key} style={segmentStyle} />;
    };

    const renderGlass = (key: string, pos: number, size: number, sillH: number) => {
      const glassH = doorHeadH - sillH;
      const glassStyle: React.CSSProperties = { 
        position: 'absolute', 
        backgroundColor: 'rgba(34, 211, 238, 0.4)', 
        border: '1px solid rgba(255,255,255,0.4)',
        backfaceVisibility: 'visible',
      };

      const segmentSize = size * WORLD_SCALE;
      const segmentPos = pos * WORLD_SCALE;

      if (isHorizontal) {
        glassStyle.left = segmentPos;
        glassStyle.width = segmentSize;
        glassStyle.bottom = sillH;
        glassStyle.height = glassH;
      } else {
        glassStyle.top = segmentPos;
        glassStyle.height = segmentSize;
        if (side === 1) { glassStyle.left = sillH; glassStyle.width = glassH; }
        else { glassStyle.right = sillH; glassStyle.width = glassH; }
      }
      return <div key={key} style={glassStyle} />;
    };

    if (openings.length === 0) {
      return <div key={`wall-${room.id}-${side}`} style={{ ...commonStyle, ...containerStyle }} />;
    }

    const segments: React.ReactNode[] = [];
    let lastPos = 0;

    openings.forEach((op, idx) => {
      const opStart = (op.position * roomDim) - (op.width / 2);
      const opEnd = (op.position * roomDim) + (op.width / 2);
      
      if (opStart > lastPos) segments.push(renderSegment(`seg-${side}-${idx}-pre`, lastPos, opStart - lastPos, 'full'));
      
      if (op.type === 'Window') {
        const sillH = (op.sillHeight || 900) * WORLD_SCALE;
        segments.push(renderSegment(`seg-${side}-${idx}-sill`, opStart, op.width, 'sill', sillH, sillH));
        segments.push(renderGlass(`seg-${side}-${idx}-glass`, opStart, op.width, sillH));
      }
      
      if (effectiveWallH > doorHeadH) {
        segments.push(renderSegment(`seg-${side}-${idx}-lint`, opStart, op.width, 'lintel'));
      }
      
      lastPos = opEnd;
    });

    if (lastPos < roomDim) segments.push(renderSegment(`seg-${side}-post`, lastPos, roomDim - lastPos, 'full'));

    return (
      <div key={`wall-container-${room.id}-${side}`} style={{ 
        position: 'absolute', 
        ...containerStyle, 
        backgroundColor: 'transparent', 
        border: 'none', 
        transformStyle: 'preserve-3d' 
      }}>
        {segments}
      </div>
    );
  };

  return (
    <div
      className="w-full h-full bg-[#0f172a] rounded-lg border border-slate-700 overflow-hidden relative group perspective-[1500px] select-none cursor-grab active:cursor-grabbing"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={() => setIsNavigating(null)}
      onMouseLeave={() => setIsNavigating(null)}
      onWheel={(e) => setZoom(prev => Math.max(0.1, Math.min(3, prev - e.deltaY * 0.001)))}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="relative transition-transform duration-75 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) rotateX(${rotation.x}deg) rotateZ(${rotation.z}deg) scale(${zoom})`,
            width: '600px',
            height: '600px',
            transformStyle: 'preserve-3d'
          }}
        >
          <div 
            className="absolute inset-[-2000px] bg-slate-800/40" 
            style={{ 
              transform: 'translateZ(-2px)', 
              backgroundSize: '50px 50px', 
              backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)' 
            }} 
          />

          {state.rooms.map((room) => (
            <div
              key={room.id}
              className="absolute"
              style={{ 
                left: room.x * WORLD_SCALE, 
                top: room.y * WORLD_SCALE, 
                width: room.width * WORLD_SCALE, 
                height: room.height * WORLD_SCALE, 
                transformStyle: 'preserve-3d', 
                transform: 'translateZ(0px)' 
              }}
            >
              <div className="absolute inset-0 shadow-2xl" style={{ backgroundColor: room.color, opacity: 0.35, transform: 'translateZ(0px)', border: '1px solid rgba(255,255,255,0.3)' }} />
              {[0, 1, 2, 3].map(side => renderWallWithOpenings(room, side as 0|1|2|3))}
              {room.amenities.map(a => {
                const height = 40; 
                return (
                  <div key={a.id} className="absolute bg-slate-300" style={{ left: a.x * WORLD_SCALE, top: a.y * WORLD_SCALE, width: a.width * WORLD_SCALE, height: a.height * WORLD_SCALE, transformStyle: 'preserve-3d', transform: `translateZ(0px) rotateZ(${a.rotation}deg)` }}>
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-100 border border-slate-400" style={{ transform: `translateZ(${height}px)`, width: '100%', height: '100%' }}>
                      <i className={`fa-solid ${AMENITY_CONFIG[a.type].icon} text-slate-800 text-xs`}></i>
                    </div>
                    <div className="absolute bg-slate-400" style={{ bottom: 0, width: '100%', height, transform: 'rotateX(-90deg)', transformOrigin: 'bottom' }} />
                    <div className="absolute bg-slate-400" style={{ top: 0, width: '100%', height, transform: 'rotateX(90deg)', transformOrigin: 'top' }} />
                    <div className="absolute bg-slate-500" style={{ left: 0, width: height, height: '100%', transform: 'rotateY(-90deg)', transformOrigin: 'left' }} />
                    <div className="absolute bg-slate-500" style={{ right: 0, width: height, height: '100%', transform: 'rotateY(90deg)', transformOrigin: 'right' }} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
        <span className="bg-blue-600 text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase shadow-2xl tracking-widest backdrop-blur-md">3D Volume Preview</span>
        <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-700/50 text-[10px] text-slate-400 space-y-1.5 backdrop-blur-lg shadow-2xl">
          <div className="flex items-center gap-2 font-bold text-slate-200"><i className="fa-solid fa-arrows-up-down text-blue-400"></i> Height: {state.wallHeight}mm</div>
          <div className="flex items-center gap-2 font-bold text-slate-200"><i className="fa-solid fa-expand text-blue-400"></i> Baseline: Millimeters</div>
        </div>
      </div>
    </div>
  );
};
