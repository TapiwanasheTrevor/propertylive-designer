
import React, { useState, useRef, useEffect } from 'react';
import { Room, AmenityType, Amenity, Opening, RoomType, OpeningType } from '../types';
import { ROOM_COLORS, GRID_SIZE, AMENITY_CONFIG } from '../constants';

interface DesignerCanvasProps {
  rooms: Room[];
  setRooms: React.Dispatch<React.SetStateAction<Room[]>>;
  selectedRoomId: string | null;
  setSelectedRoomId: (id: string | null) => void;
  selectedOpeningId: string | null;
  setSelectedOpeningId: (id: string | null) => void;
  selectedAmenityId: string | null;
  setSelectedAmenityId: (id: string | null) => void;
}

type ActionType = 'move-room' | 'resize-room' | 'move-amenity' | 'none';
type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const VISUAL_SCALE = 0.12;
const CANVAS_SIZE_MM = 20000; 

export const DesignerCanvas: React.FC<DesignerCanvasProps> = ({ 
  rooms, 
  setRooms,
  selectedRoomId,
  setSelectedRoomId,
  selectedOpeningId,
  setSelectedOpeningId,
  selectedAmenityId,
  setSelectedAmenityId
}) => {
  const [activeAction, setActiveAction] = useState<ActionType>('none');
  const [resizeDir, setResizeDir] = useState<ResizeDirection | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0, startX: 0, startY: 0, startW: 0, startH: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Center scroll on mount
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = (CANVAS_SIZE_MM * VISUAL_SCALE) / 2 - containerRef.current.clientWidth / 2;
      containerRef.current.scrollTop = (CANVAS_SIZE_MM * VISUAL_SCALE) / 2 - containerRef.current.clientHeight / 2;
    }
  }, []);

  const handleMouseDownRoom = (e: React.MouseEvent, id: string, type: ActionType, direction?: ResizeDirection) => {
    e.stopPropagation();
    setSelectedRoomId(id);
    setSelectedAmenityId(null);
    setSelectedOpeningId(null);
    const room = rooms.find(r => r.id === id);
    if (!room) return;

    setActiveAction(type);
    if (direction) setResizeDir(direction);
    setDragOffset({
      x: e.clientX,
      y: e.clientY,
      startX: room.x,
      startY: room.y,
      startW: room.width,
      startH: room.height,
    });
  };

  const handleMouseDownAmenity = (e: React.MouseEvent, roomId: string, amenityId: string) => {
    e.stopPropagation();
    setSelectedRoomId(roomId);
    setSelectedAmenityId(amenityId);
    setSelectedOpeningId(null);
    setActiveAction('move-amenity');
    
    const room = rooms.find(r => r.id === roomId);
    const amenity = room?.amenities.find(a => a.id === amenityId);
    if (!amenity) return;

    setDragOffset({
      x: e.clientX,
      y: e.clientY,
      startX: amenity.x,
      startY: amenity.y,
      startW: amenity.width,
      startH: amenity.height,
    });
  };

  const handleOpeningClick = (e: React.MouseEvent, roomId: string, openingId: string) => {
    e.stopPropagation();
    setSelectedRoomId(roomId);
    setSelectedOpeningId(openingId);
    setSelectedAmenityId(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // Update HUD cursor position
    if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const boardX = (e.clientX - rect.left + containerRef.current.scrollLeft) / VISUAL_SCALE;
        const boardY = (e.clientY - rect.top + containerRef.current.scrollTop) / VISUAL_SCALE;
        setMousePos({ x: Math.round(boardX), y: Math.round(boardY) });
    }

    if (activeAction === 'none' || !selectedRoomId) return;

    const dx_mm = (e.clientX - dragOffset.x) / VISUAL_SCALE;
    const dy_mm = (e.clientY - dragOffset.y) / VISUAL_SCALE;

    setRooms(prev => prev.map(room => {
      if (room.id !== selectedRoomId) return room;

      if (activeAction === 'move-room') {
        return {
          ...room,
          x: Math.round((dragOffset.startX + dx_mm) / GRID_SIZE) * GRID_SIZE,
          y: Math.round((dragOffset.startY + dy_mm) / GRID_SIZE) * GRID_SIZE,
        };
      }

      if (activeAction === 'resize-room' && resizeDir) {
        let { x, y, width, height } = room;
        if (resizeDir.includes('w')) {
          const newX = Math.round((dragOffset.startX + dx_mm) / GRID_SIZE) * GRID_SIZE;
          const newW = dragOffset.startW - (newX - dragOffset.startX);
          if (newW >= GRID_SIZE * 2) { x = newX; width = newW; }
        } else if (resizeDir.includes('e')) {
          width = Math.max(GRID_SIZE * 2, Math.round((dragOffset.startW + dx_mm) / GRID_SIZE) * GRID_SIZE);
        }
        if (resizeDir.includes('n')) {
          const newY = Math.round((dragOffset.startY + dy_mm) / GRID_SIZE) * GRID_SIZE;
          const newH = dragOffset.startH - (newY - dragOffset.startY);
          if (newH >= GRID_SIZE * 2) { y = newY; height = newH; }
        } else if (resizeDir.includes('s')) {
          height = Math.max(GRID_SIZE * 2, Math.round((dragOffset.startH + dy_mm) / GRID_SIZE) * GRID_SIZE);
        }
        return { ...room, x, y, width, height };
      }

      if (activeAction === 'move-amenity' && selectedAmenityId) {
        return {
          ...room,
          amenities: room.amenities.map(a => {
            if (a.id !== selectedAmenityId) return a;
            const nx = Math.max(0, Math.min(room.width - a.width, Math.round((dragOffset.startX + dx_mm) / 50) * 50));
            const ny = Math.max(0, Math.min(room.height - a.height, Math.round((dragOffset.startY + dy_mm) / 50) * 50));
            return { ...a, x: nx, y: ny };
          })
        };
      }
      return room;
    }));
  };

  const addOpening = (type: OpeningType, side: 0 | 1 | 2 | 3) => {
    if (!selectedRoomId) return;
    const newOpening: Opening = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      side,
      position: 0.5,
      width: type === 'Door' ? 900 : 1200,
      sillHeight: type === 'Window' ? 900 : 0
    };
    setRooms(prev => prev.map(r => r.id === selectedRoomId ? { ...r, doors: [...r.doors, newOpening] } : r));
    setSelectedOpeningId(newOpening.id);
  };

  const addAmenity = (type: AmenityType) => {
    if (!selectedRoomId) return;
    const config = AMENITY_CONFIG[type];
    const newAmenity: Amenity = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      x: GRID_SIZE,
      y: GRID_SIZE,
      width: config.width,
      height: config.height,
      rotation: 0
    };
    setRooms(prev => prev.map(r => r.id === selectedRoomId ? { ...r, amenities: [...r.amenities, newAmenity] } : r));
  };

  const renderResizeHandle = (id: string, dir: ResizeDirection, className: string) => (
    <div
      className={`absolute bg-white border border-slate-400 opacity-0 group-hover:opacity-100 z-30 ${className} ${selectedRoomId === id ? 'opacity-100 shadow-md' : ''}`}
      style={{ width: 8, height: 8 }}
      onMouseDown={(e) => handleMouseDownRoom(e, id, 'resize-room', dir)}
      onClick={(e) => e.stopPropagation()}
    />
  );

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-[#0f172a]">
      {/* Drafting HUD Bar (Top) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[80] flex items-center gap-4 bg-slate-900/90 border border-slate-700/50 px-6 py-2 rounded-full backdrop-blur shadow-2xl pointer-events-none">
         <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
           <i className="fa-solid fa-crosshairs text-blue-500"></i>
           X: <span className="text-white font-mono">{mousePos.x}</span>
           Y: <span className="text-white font-mono">{mousePos.y}</span>
         </div>
         <div className="w-px h-3 bg-slate-700"></div>
         <div className="text-[10px] font-black text-slate-500 uppercase">
           Grid: <span className="text-blue-400">{GRID_SIZE}mm</span>
         </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-slate-700"
        onMouseMove={handleMouseMove}
        onMouseUp={() => { setActiveAction('none'); setResizeDir(null); }}
        onMouseLeave={() => { setActiveAction('none'); setResizeDir(null); }}
        onClick={() => { setSelectedRoomId(null); setSelectedAmenityId(null); setSelectedOpeningId(null); }}
      >
        <div
          className="relative bg-[#1e293b]"
          style={{
            width: `${CANVAS_SIZE_MM * VISUAL_SCALE}px`,
            height: `${CANVAS_SIZE_MM * VISUAL_SCALE}px`,
            backgroundImage: `radial-gradient(#334155 1.5px, transparent 1.5px)`,
            backgroundSize: `${GRID_SIZE * VISUAL_SCALE}px ${GRID_SIZE * VISUAL_SCALE}px`
          }}
        >
          {rooms.map(room => (
            <div
              key={room.id}
              className={`absolute flex flex-col items-center justify-center border-2 transition-shadow group ${selectedRoomId === room.id ? 'border-blue-400 shadow-xl z-20' : 'border-white/10'}`}
              style={{ 
                left: room.x * VISUAL_SCALE, 
                top: room.y * VISUAL_SCALE, 
                width: room.width * VISUAL_SCALE, 
                height: room.height * VISUAL_SCALE, 
                backgroundColor: room.color + '22',
                borderStyle: room.type === 'Demarcation' ? 'dashed' : 'solid'
              }}
              onMouseDown={(e) => handleMouseDownRoom(e, room.id, 'move-room')}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[9px] font-black text-white/40 uppercase pointer-events-none tracking-tighter select-none">{room.type}</span>
              
              {selectedRoomId === room.id && (
                <>
                  <div className="absolute top-[-25px] left-0 w-full flex items-center justify-center pointer-events-none">
                    <div className="h-[1px] bg-blue-400 w-full relative">
                      <div className="absolute left-0 top-[-2px] w-[5px] h-[5px] border-l border-t border-blue-400 rotate-[-45deg]" />
                      <div className="absolute right-0 top-[-2px] w-[5px] h-[5px] border-r border-t border-blue-400 rotate-[45deg]" />
                    </div>
                    <span className="absolute bg-[#1e293b] px-1 text-[9px] font-bold text-blue-400">{room.width}mm</span>
                  </div>
                  <div className="absolute left-[-45px] top-0 h-full flex items-center justify-center pointer-events-none">
                    <div className="w-[1px] bg-blue-400 h-full relative">
                      <div className="absolute top-0 left-[-2px] w-[5px] h-[5px] border-l border-t border-blue-400 rotate-[45deg]" />
                      <div className="absolute bottom-0 left-[-2px] w-[5px] h-[5px] border-l border-b border-blue-400 rotate-[-45deg]" />
                    </div>
                    <span className="absolute bg-[#1e293b] px-1 text-[9px] font-bold text-blue-400 rotate-[-90deg] whitespace-nowrap">{room.height}mm</span>
                  </div>
                </>
              )}

              {room.amenities.map(a => (
                <div
                  key={a.id}
                  className={`absolute bg-slate-700/80 border flex items-center justify-center rounded-sm transition-all ${selectedAmenityId === a.id ? 'border-blue-400 scale-110 shadow-lg z-50' : 'border-slate-500'}`}
                  style={{ left: a.x * VISUAL_SCALE, top: a.y * VISUAL_SCALE, width: a.width * VISUAL_SCALE, height: a.height * VISUAL_SCALE, transform: `rotate(${a.rotation}deg)` }}
                  onMouseDown={(e) => handleMouseDownAmenity(e, room.id, a.id)}
                  onClick={(e) => e.stopPropagation()}
                >
                  <i className={`fa-solid ${AMENITY_CONFIG[a.type].icon} text-slate-300`} style={{ fontSize: `${Math.max(10, a.width * VISUAL_SCALE * 0.4)}px` }}></i>
                </div>
              ))}

              {room.doors.map(opening => {
                const baseW = opening.width * VISUAL_SCALE;
                const style: React.CSSProperties = { 
                  position: 'absolute', 
                  backgroundColor: opening.type === 'Window' ? '#22d3ee' : '#fff', 
                  border: selectedOpeningId === opening.id ? '2px solid #3b82f6' : '1px solid #000', 
                  zIndex: 40,
                  cursor: 'pointer'
                };
                if (opening.side === 0) { style.top = -4; style.left = `${opening.position * 100}%`; style.width = baseW; style.height = 8; style.transform = 'translateX(-50%)'; }
                if (opening.side === 2) { style.bottom = -4; style.left = `${opening.position * 100}%`; style.width = baseW; style.height = 8; style.transform = 'translateX(-50%)'; }
                if (opening.side === 1) { style.right = -4; style.top = `${opening.position * 100}%`; style.height = baseW; style.width = 8; style.transform = 'translateY(-50%)'; }
                if (opening.side === 3) { style.left = -4; style.top = `${opening.position * 100}%`; style.height = baseW; style.width = 8; style.transform = 'translateY(-50%)'; }
                return <div key={opening.id} style={style} onClick={(e) => handleOpeningClick(e, room.id, opening.id)} />;
              })}

              {renderResizeHandle(room.id, 'nw', 'top-[-4px] left-[-4px] cursor-nwse-resize')}
              {renderResizeHandle(room.id, 'ne', 'top-[-4px] right-[-4px] cursor-nesw-resize')}
              {renderResizeHandle(room.id, 'sw', 'bottom-[-4px] left-[-4px] cursor-nesw-resize')}
              {renderResizeHandle(room.id, 'se', 'bottom-[-4px] right-[-4px] cursor-nwse-resize')}
            </div>
          ))}
        </div>
      </div>

      {/* Quick Action Toolbar (Revit-style Floating) */}
      {selectedRoomId && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-900 border border-slate-700 p-2 rounded-xl shadow-2xl z-[90] animate-in slide-in-from-bottom-2 duration-200">
           <button onClick={() => addOpening('Door', 0)} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-[10px] font-black uppercase tracking-tighter text-blue-400 flex items-center gap-2"><i className="fa-solid fa-door-open"></i> Add Door</button>
           <button onClick={() => addOpening('Window', 0)} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-[10px] font-black uppercase tracking-tighter text-cyan-400 flex items-center gap-2"><i className="fa-solid fa-window-maximize"></i> Add Window</button>
           <div className="w-px h-6 bg-slate-700 mx-1"></div>
           <button onClick={() => addAmenity('Toilet')} className="p-2 hover:bg-slate-800 rounded text-slate-400"><i className="fa-solid fa-toilet"></i></button>
           <button onClick={() => addAmenity('Shower')} className="p-2 hover:bg-slate-800 rounded text-slate-400"><i className="fa-solid fa-shower"></i></button>
           <button onClick={() => addAmenity('Bed')} className="p-2 hover:bg-slate-800 rounded text-slate-400"><i className="fa-solid fa-bed"></i></button>
        </div>
      )}
    </div>
  );
};
