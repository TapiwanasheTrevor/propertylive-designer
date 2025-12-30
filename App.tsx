
import React, { useState, useEffect, useRef } from 'react';
import { Room, DesignState, AISuggestion, Opening, Amenity } from './types';
import { DesignerCanvas } from './components/DesignerCanvas';
import { BOQEngine } from './components/BOQEngine';
import { Visualizer3D } from './components/Visualizer3D';
import { getDesignFeedback } from './services/aiService';
import { ROOM_COLORS, AMENITY_CONFIG, GRID_SIZE } from './constants';

const App: React.FC = () => {
  // Center initial rooms in the 20m canvas
  const [rooms, setRooms] = useState<Room[]>([
    { 
      id: '1', 
      type: 'Living Room', 
      x: 8000, y: 8000, width: 4800, height: 3600, 
      color: ROOM_COLORS['Living Room'], 
      wallThickness: 'OneBrick', 
      brickType: 'LoadBearing', 
      doors: [{ id: 'd1', type: 'Door', side: 0, position: 0.5, width: 900 }], 
      amenities: [{ id: 'a1', type: 'Sofa', x: 200, y: 2500, width: 2200, height: 900, rotation: 0 }] 
    },
    { 
      id: '2', 
      type: 'Kitchen', 
      x: 12800, y: 8000, width: 3000, height: 3600, 
      color: ROOM_COLORS['Kitchen'], 
      wallThickness: 'HalfBrick', 
      brickType: 'Common', 
      doors: [], 
      amenities: [{ id: 'a2', type: 'Stove', x: 1200, y: 100, width: 600, height: 600, rotation: 0 }] 
    },
  ]);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedAmenityId, setSelectedAmenityId] = useState<string | null>(null);
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(null);

  const [finishTier, setFinishTier] = useState<'Basic' | 'Standard' | 'Premium'>('Standard');
  const [wallHeight, setWallHeight] = useState(2700);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'design' | 'cost' | '3d'>('design');

  const selectedRoom = rooms.find(r => r.id === selectedRoomId);
  const selectedOpening = selectedRoom?.doors.find(d => d.id === selectedOpeningId);
  const selectedAmenity = selectedRoom?.amenities.find(a => a.id === selectedAmenityId);

  const designState: DesignState = {
    rooms,
    walls: [],
    finishTier,
    region: 'Lagos, Nigeria',
    wallHeight
  };

  const addRoom = (type: keyof typeof ROOM_COLORS) => {
    const newRoom: Room = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      x: 8000,
      y: 8000,
      width: 3500,
      height: 3500,
      color: ROOM_COLORS[type],
      wallThickness: 'HalfBrick',
      brickType: 'Common',
      doors: [],
      amenities: []
    };
    setRooms(prev => [...prev, newRoom]);
    setSelectedRoomId(newRoom.id);
  };

  const handleAiFeedback = async () => {
    setIsAiLoading(true);
    const feedback = await getDesignFeedback(designState);
    setSuggestions(feedback);
    setIsAiLoading(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
        if (rooms.length > 0) handleAiFeedback();
    }, 5000);
    return () => clearTimeout(timer);
  }, [rooms, finishTier, wallHeight]);

  // Contextual update functions
  const updateRoomProperty = (roomId: string, field: keyof Room, value: any) => {
    setRooms(prev => prev.map(r => r.id === roomId ? { ...r, [field]: value } : r));
  };

  const updateOpeningProperty = (roomId: string, openingId: string, field: keyof Opening, value: any) => {
    setRooms(prev => prev.map(r => r.id === roomId ? {
      ...r,
      doors: r.doors.map(d => d.id === openingId ? { ...d, [field]: value } : d)
    } : r));
  };

  return (
    <div className="flex flex-col h-screen bg-[#0f172a] text-slate-200">
      <header className="h-14 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-[100]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center shadow-lg shadow-blue-600/20">
            <i className="fa-solid fa-house-chimney-window text-sm text-white"></i>
          </div>
          <div>
            <h1 className="font-black text-sm leading-none tracking-tight">PropertyLive <span className="text-blue-500 ml-1">v2.1</span></h1>
            <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest">Architectural Design Suite</p>
          </div>
        </div>

        <div className="flex bg-slate-800/50 rounded-lg p-0.5 border border-slate-700/50">
          {(['design', 'cost', '3d'] as const).map(tab => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab)} 
              className={`px-4 py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-blue-600 text-white shadow-lg' : 'hover:text-white text-slate-500'}`}
            >
              {tab === 'design' ? 'Drafting' : tab === 'cost' ? 'Estimate' : '3D View'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
           <div className="px-3 py-1 bg-slate-800 rounded text-[10px] font-bold text-slate-400 border border-slate-700">
              Total: <span className="text-white ml-1">{(rooms.reduce((acc, r) => acc + (r.width * r.height / 1000000), 0)).toFixed(1)} m²</span>
           </div>
           <button className="bg-blue-600 hover:bg-blue-500 px-4 py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition-all shadow-lg active:scale-95">Publish Plan</button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left: Component Browser (Revit style) */}
        <aside className="w-64 border-r border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-900/20">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <i className="fa-solid fa-layer-group text-blue-500"></i> Zone Palette
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div className="grid grid-cols-1 gap-1.5">
              {Object.keys(ROOM_COLORS).map((type) => (
                <button 
                  key={type} 
                  onClick={() => addRoom(type as any)} 
                  className="flex items-center gap-3 p-2.5 bg-slate-800/30 border border-slate-800/50 rounded-lg hover:border-blue-500 hover:bg-slate-800/60 transition-all group active:scale-[0.98]"
                >
                  <div className="w-2.5 h-2.5 rounded-sm shadow-sm" style={{ backgroundColor: ROOM_COLORS[type as any] }}></div>
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-200 uppercase tracking-tighter">{type}</span>
                </button>
              ))}
            </div>

            <div className="pt-6 border-t border-slate-800/50">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <i className="fa-solid fa-sliders text-blue-500"></i> Global Params
              </h3>
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex justify-between text-[9px] font-black uppercase text-slate-500">
                    <span>Wall Height</span>
                    <span className="text-blue-500">{wallHeight}mm</span>
                  </div>
                  <input type="range" min="2100" max="4500" step="100" value={wallHeight} onChange={(e) => setWallHeight(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-blue-500"/>
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-500 uppercase">Finish Grade</label>
                  <select 
                    value={finishTier} 
                    onChange={(e) => setFinishTier(e.target.value as any)}
                    className="w-full bg-slate-800/50 border border-slate-700 text-[10px] p-2 rounded outline-none text-slate-300 font-bold"
                  >
                    <option value="Basic">Basic (Standard Concrete)</option>
                    <option value="Standard">Standard (Plaster & Paint)</option>
                    <option value="Premium">Premium (Cladding & Tiles)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Center: Expansive Drafting Area */}
        <section className="flex-1 relative bg-[#0f172a] overflow-hidden">
          {activeTab === 'design' && (
            <DesignerCanvas 
              rooms={rooms} 
              setRooms={setRooms} 
              selectedRoomId={selectedRoomId}
              setSelectedRoomId={setSelectedRoomId}
              selectedOpeningId={selectedOpeningId}
              setSelectedOpeningId={setSelectedOpeningId}
              selectedAmenityId={selectedAmenityId}
              setSelectedAmenityId={setSelectedAmenityId}
            />
          )}
          {activeTab === 'cost' && <div className="p-8 h-full"><BOQEngine state={designState} /></div>}
          {activeTab === '3d' && <div className="p-8 h-full"><Visualizer3D state={designState} /></div>}
        </section>

        {/* Right: Properties Palette (Contextual) */}
        <aside className="w-72 border-l border-slate-800 bg-slate-900/60 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-900/20">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <i className={`fa-solid ${selectedRoomId ? 'fa-list-check text-blue-500' : 'fa-wand-magic-sparkles text-purple-500'}`}></i> 
              {selectedRoomId ? 'Properties' : 'Project Insights'}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {!selectedRoomId ? (
              <div className="space-y-4">
                {isAiLoading ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center gap-4">
                    <div className="animate-spin h-6 w-6 border-2 border-purple-500 border-t-transparent rounded-full"></div>
                    <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Running AI Structural Audit...</span>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="p-8 text-center bg-slate-800/20 border border-dashed border-slate-800 rounded-2xl">
                    <p className="text-[10px] text-slate-600 uppercase font-black tracking-tight leading-loose">Draft your layout to trigger<br/>automatic analysis</p>
                  </div>
                ) : (
                  suggestions.map((s, i) => (
                    <div key={i} className="bg-slate-800/30 border border-slate-800 p-4 rounded-xl group hover:border-purple-500/30 transition-all shadow-sm">
                      <span className="text-[8px] font-black uppercase text-purple-500 block mb-1 tracking-widest">{s.category}</span>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-medium mb-3">{s.suggestion}</p>
                      <div className="text-[8px] font-black text-green-400 bg-green-400/5 px-2 py-1 rounded border border-green-400/10 uppercase">
                        {s.impact}
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                {/* Object Selector (Room/Opening/Amenity) */}
                <div className="space-y-1">
                   <div className="text-[9px] font-black text-blue-500 uppercase mb-2">Selected: {selectedRoom?.type}</div>
                   
                   {/* Context Tabs for selecting nested items */}
                   <div className="flex bg-slate-800 rounded p-1 mb-4">
                      <button 
                        onClick={() => {setSelectedOpeningId(null); setSelectedAmenityId(null);}}
                        className={`flex-1 py-1 text-[8px] font-black uppercase rounded ${!selectedOpeningId && !selectedAmenityId ? 'bg-slate-700 text-white' : 'text-slate-500'}`}
                      >Room</button>
                      <button 
                        disabled={selectedRoom?.doors.length === 0}
                        onClick={() => selectedRoom?.doors[0] && setSelectedOpeningId(selectedRoom.doors[0].id)}
                        className={`flex-1 py-1 text-[8px] font-black uppercase rounded ${selectedOpeningId ? 'bg-slate-700 text-white' : 'text-slate-500'}`}
                      >Apertures</button>
                   </div>

                   {selectedOpening ? (
                     <div className="space-y-4 bg-blue-600/5 p-3 rounded-lg border border-blue-500/20">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">{selectedOpening.type}</span>
                          <button onClick={() => updateRoomProperty(selectedRoomId, 'doors', selectedRoom?.doors.filter(d => d.id !== selectedOpeningId))} className="text-red-500 hover:text-red-400 text-xs"><i className="fa-solid fa-trash-can"></i></button>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">Width (mm)</label>
                            <input type="number" value={selectedOpening.width} onChange={(e) => updateOpeningProperty(selectedRoomId, selectedOpeningId, 'width', parseInt(e.target.value) || 0)} className="w-full bg-slate-900 border border-slate-700 text-xs p-2 rounded text-white outline-none focus:border-blue-500"/>
                          </div>
                          <div>
                            <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">Wall Alignment</label>
                            <input type="range" min="0.05" max="0.95" step="0.01" value={selectedOpening.position} onChange={(e) => updateOpeningProperty(selectedRoomId, selectedOpeningId, 'position', parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded appearance-none cursor-pointer accent-blue-500"/>
                          </div>
                        </div>
                     </div>
                   ) : (
                     <div className="space-y-5">
                       <div>
                         <label className="text-[9px] font-black text-slate-500 uppercase mb-2 block tracking-widest">Dimensions</label>
                         <div className="grid grid-cols-2 gap-2">
                            <div className="bg-slate-800/50 p-2 rounded-lg border border-slate-700/50">
                               <div className="text-[7px] text-slate-500 uppercase mb-1">Width (mm)</div>
                               <input type="number" value={selectedRoom?.width} onChange={(e) => updateRoomProperty(selectedRoomId, 'width', parseInt(e.target.value) || 0)} className="w-full bg-transparent text-xs text-white font-mono outline-none"/>
                            </div>
                            <div className="bg-slate-800/50 p-2 rounded-lg border border-slate-700/50">
                               <div className="text-[7px] text-slate-500 uppercase mb-1">Height (mm)</div>
                               <input type="number" value={selectedRoom?.height} onChange={(e) => updateRoomProperty(selectedRoomId, 'height', parseInt(e.target.value) || 0)} className="w-full bg-transparent text-xs text-white font-mono outline-none"/>
                            </div>
                         </div>
                       </div>

                       <div>
                          <label className="text-[9px] font-black text-slate-500 uppercase mb-2 block tracking-widest">Structure</label>
                          <select 
                            value={selectedRoom?.wallThickness}
                            onChange={(e) => updateRoomProperty(selectedRoomId, 'wallThickness', e.target.value as any)}
                            className="w-full bg-slate-800 border border-slate-700 text-[10px] p-2 rounded outline-none text-slate-300 font-bold mb-2"
                          >
                            <option value="HalfBrick">115mm Structural Partition</option>
                            <option value="OneBrick">230mm Load-Bearing Wall</option>
                          </select>
                       </div>

                       <div className="pt-4 border-t border-slate-800">
                          <button 
                            onClick={() => { setRooms(prev => prev.filter(r => r.id !== selectedRoomId)); setSelectedRoomId(null); }}
                            className="w-full p-2 bg-red-600/10 border border-red-600/30 text-red-500 rounded text-[9px] font-black uppercase hover:bg-red-600 hover:text-white transition-all"
                          >Delete Zone</button>
                       </div>
                     </div>
                   )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
};

export default App;
