
import React, { useState, useEffect, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

/** 
 * TYPES 
 */
type UserRole = 'customer' | 'driver';
type RideStatus = 'requested' | 'accepted' | 'completed' | 'paid' | 'cancelled';

interface User {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  wallet: number;
}

interface Ride {
  id: string;
  customerId: string;
  driverId?: string;
  status: RideStatus;
  pickup: [number, number];
  drop: [number, number];
  fare: number;
}

/**
 * MOCK DATABASE SYSTEM
 */
const mockDb = {
  users: [
    { uid: 'u1', name: 'Jaamac Macmiil', email: 'jaamac@test.com', role: 'customer', wallet: 500 },
    { uid: 'u2', name: 'Cali Wade', email: 'cali@test.com', role: 'driver', wallet: 200 }
  ] as User[],
  rides: [] as Ride[],
  listeners: [] as Function[],
  subscribe(cb: Function) {
    this.listeners.push(cb);
    return () => { this.listeners = this.listeners.filter(l => l !== cb); };
  },
  notify() { this.listeners.forEach(l => l()); },
  login(email: string) { return this.users.find(u => u.email === email) || null; },
  register(name: string, email: string, role: UserRole) {
    const newUser = { uid: 'u' + Math.random(), name, email, role, wallet: 500 };
    this.users.push(newUser);
    this.notify();
    return newUser;
  },
  createRide(customerId: string, pickup: [number, number], drop: [number, number]) {
    const ride: Ride = { id: 'r' + Math.random(), customerId, status: 'requested', pickup, drop, fare: 15 };
    this.rides.push(ride);
    this.notify();
    return ride;
  },
  updateRide(id: string, updates: Partial<Ride>) {
    const ride = this.rides.find(r => r.id === id);
    if (ride) {
      Object.assign(ride, updates);
      this.notify();
    }
  }
};

/**
 * AI SERVICE (GEMINI)
 */
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const getAiAdvice = async (prompt: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "Waxaad tahay kaaliye safar oo u shaqeeya DjiB Taxi ee Jabuuti. U jawaab macaamiisha si saaxiibtinimo leh adoo isticmaalaya Af-Soomaali kooban. Ka caawi meelaha caanka ah iyo qiimaha safarka.",
      }
    });
    return response.text || "Waan ka xumahay, hadda ma heli karo jawaab.";
  } catch (e) {
    return "Cillad ayaa dhacday markaan isku dayay inaan AI la xidhiidho.";
  }
};

/**
 * COMPONENTS
 */

const LeafletMap = ({ pickup, drop, onSelect }: { pickup?: [number, number], drop?: [number, number], onSelect: (ll: [number, number]) => void }) => {
  const mapRef = useRef<any>(null);
  const markersRef = useRef<{ pickup?: any, drop?: any }>({});

  useEffect(() => {
    // @ts-ignore
    const L = window.L;
    if (!mapRef.current) {
      mapRef.current = L.map('map-el', { zoomControl: false }).setView([11.5721, 43.1456], 13);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png').addTo(mapRef.current);
      mapRef.current.on('click', (e: any) => onSelect([e.latlng.lat, e.latlng.lng]));
    }
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, []);

  useEffect(() => {
    // @ts-ignore
    const L = window.L;
    if (!mapRef.current) return;

    if (pickup) {
      if (markersRef.current.pickup) markersRef.current.pickup.setLatLng(pickup);
      else markersRef.current.pickup = L.marker(pickup, { icon: L.divIcon({ html: '<i class="fa fa-map-marker-alt text-blue-600 text-3xl"></i>', className: '', iconSize: [30, 30] }) }).addTo(mapRef.current);
    }
    if (drop) {
      if (markersRef.current.drop) markersRef.current.drop.setLatLng(drop);
      else markersRef.current.drop = L.marker(drop, { icon: L.divIcon({ html: '<i class="fa fa-flag-checkered text-red-600 text-3xl"></i>', className: '', iconSize: [30, 30] }) }).addTo(mapRef.current);
    }
  }, [pickup, drop]);

  return <div id="map-el" className="w-full h-full"></div>;
};

const GeminiAssistant = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [chat, setChat] = useState<{ r: 'u' | 'a', t: string }[]>([]);
  const [loading, setLoading] = useState(false);

  const send = async () => {
    if (!input.trim()) return;
    const msg = input; setInput('');
    setChat(prev => [...prev, { r: 'u', t: msg }]);
    setLoading(true);
    const res = await getAiAdvice(msg);
    setChat(prev => [...prev, { r: 'a', t: res }]);
    setLoading(false);
  };

  return (
    <div className="fixed bottom-24 right-4 z-[999]">
      {open ? (
        <div className="bg-white rounded-2xl shadow-2xl w-72 h-96 flex flex-col overflow-hidden border border-gray-100 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-blue-600 p-3 text-white flex justify-between items-center">
            <span className="font-bold flex items-center gap-2"><i className="fa fa-robot"></i> DjiB AI</span>
            <button onClick={() => setOpen(false)}><i className="fa fa-times"></i></button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 no-scrollbar bg-gray-50">
            {chat.map((c, i) => (
              <div key={i} className={`flex ${c.r === 'u' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-2 rounded-xl text-xs max-w-[85%] ${c.r === 'u' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border rounded-tl-none shadow-sm text-gray-700'}`}>
                  {c.t}
                </div>
              </div>
            ))}
            {loading && <div className="text-[10px] text-blue-500 animate-pulse">AI ayaa qoraya...</div>}
          </div>
          <div className="p-2 border-t flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="I weydii wax..." className="flex-1 text-xs p-2 bg-gray-100 rounded-lg outline-none" />
            <button onClick={send} className="bg-blue-600 text-white p-2 rounded-lg"><i className="fa fa-paper-plane"></i></button>
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center border-4 border-white hover:scale-110 transition">
          <i className="fa fa-robot text-2xl"></i>
        </button>
      )}
    </div>
  );
};

/**
 * MAIN APP
 */
const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [isReg, setIsReg] = useState(false);
  const [role, setRole] = useState<UserRole>('customer');
  const [name, setName] = useState('');

  const [pickup, setPickup] = useState<[number, number] | undefined>();
  const [drop, setDrop] = useState<[number, number] | undefined>();
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [requests, setRequests] = useState<Ride[]>([]);

  useEffect(() => {
    const sub = mockDb.subscribe(() => {
      if (!user) return;
      const myRide = mockDb.rides.find(r => 
        (user.role === 'customer' && r.customerId === user.uid && r.status !== 'paid') ||
        (user.role === 'driver' && r.driverId === user.uid && r.status !== 'paid')
      );
      setActiveRide(myRide || null);
      if (user.role === 'driver') {
        setRequests(mockDb.rides.filter(r => r.status === 'requested'));
      }
    });
    return sub;
  }, [user]);

  const handleAuth = () => {
    if (isReg) {
      const u = mockDb.register(name, email, role);
      setUser(u);
    } else {
      const u = mockDb.login(email);
      if (u) setUser(u); else alert("Email-ka lama helin. Demo: jaamac@test.com");
    }
  };

  const logout = () => { setUser(null); setActiveRide(null); setPickup(undefined); setDrop(undefined); };

  if (!user) {
    return (
      <div className="min-h-screen bg-blue-600 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-yellow-400 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg text-blue-900 text-4xl">
              <i className="fa fa-taxi"></i>
            </div>
            <h1 className="text-3xl font-black text-blue-900 tracking-tighter italic">DjiB Taxi</h1>
            <p className="text-gray-400 text-sm">Ku soo dhawoow Jabuuti!</p>
          </div>

          <div className="space-y-4">
            {isReg && (
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Magacaaga oo buuxa" className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 outline-none" />
            )}
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email-kaaga" className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 outline-none" />
            
            {isReg && (
              <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
                <button onClick={() => setRole('customer')} className={`flex-1 p-2 rounded-lg text-sm font-bold ${role === 'customer' ? 'bg-white shadow text-blue-600' : 'text-gray-400'}`}>Customer</button>
                <button onClick={() => setRole('driver')} className={`flex-1 p-2 rounded-lg text-sm font-bold ${role === 'driver' ? 'bg-white shadow text-blue-600' : 'text-gray-400'}`}>Driver</button>
              </div>
            )}

            <button onClick={handleAuth} className="w-full bg-yellow-400 text-blue-900 font-black py-4 rounded-xl shadow-lg hover:bg-yellow-500 transition active:scale-95 uppercase tracking-widest">
              {isReg ? 'Ku biir' : 'Soo gal'}
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-gray-500">
            {isReg ? 'Account ma leedahay?' : 'Account ma lihi?'}
            <button onClick={() => setIsReg(!isReg)} className="text-blue-600 font-bold ml-1 underline">{isReg ? 'Soo gal' : 'Is-diiwaangeli'}</button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden relative">
      {/* HEADER */}
      <header className="px-6 py-4 flex justify-between items-center bg-white border-b z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center text-blue-900 text-sm">
            <i className="fa fa-taxi"></i>
          </div>
          <span className="font-black text-blue-900 italic uppercase">DjiB</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter leading-none">Wallet</p>
            <p className="text-sm font-black text-green-600">${user.wallet.toFixed(2)}</p>
          </div>
          <div className="w-10 h-10 bg-blue-100 rounded-full border-2 border-white shadow-sm overflow-hidden">
             <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="avatar" />
          </div>
        </div>
      </header>

      {/* MAP AREA */}
      <main className="flex-1 relative">
        <LeafletMap pickup={pickup || activeRide?.pickup} drop={drop || activeRide?.drop} onSelect={(ll) => {
          if (!activeRide) {
            if (!pickup) setPickup(ll); else if (!drop) setDrop(ll); else { setPickup(ll); setDrop(undefined); }
          }
        }} />

        {/* BOTTOM ACTION PANEL */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-md z-20">
          <div className="bg-white rounded-3xl p-6 custom-shadow border border-gray-50 transform transition-all">
            {user.role === 'customer' ? (
              <div>
                {!activeRide ? (
                  <>
                    <h2 className="text-xl font-black text-blue-900 mb-4 tracking-tighter uppercase">Xaggee u socotaa?</h2>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
                        <i className="fa fa-circle text-blue-500 text-[8px]"></i>
                        <span className={`text-xs font-bold ${pickup ? 'text-gray-800' : 'text-gray-400'}`}>
                          {pickup ? 'Meesha lagaa qaadayo waa diyaar' : 'Khariidadda ka dooro meesha lagaa qaadayo'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
                        <i className="fa fa-square text-red-500 text-[8px]"></i>
                        <span className={`text-xs font-bold ${drop ? 'text-gray-800' : 'text-gray-400'}`}>
                          {drop ? 'Meesha aad u socoto waa diyaar' : 'Khariidadda ka dooro meesha aad u socoto'}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={() => pickup && drop && mockDb.createRide(user.uid, pickup, drop)}
                      disabled={!pickup || !drop}
                      className={`w-full py-4 rounded-2xl font-black shadow-lg transition flex items-center justify-center gap-3 ${pickup && drop ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-400'}`}
                    >
                      <i className="fa fa-paper-plane"></i> DALBO TAXI - $15.00
                    </button>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto flex items-center justify-center mb-3">
                      <i className={`fa ${activeRide.status === 'requested' ? 'fa-spinner fa-spin' : 'fa-car-side'} text-blue-600 text-2xl`}></i>
                    </div>
                    <h3 className="font-black text-blue-900 uppercase tracking-tighter">
                      {activeRide.status === 'requested' ? 'Wade ayaa la raadinayaa...' : `Xaaladda: ${activeRide.status}`}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 mb-6">Waxaannu helaynaa wadaha kuugu dhaw.</p>
                    {activeRide.status === 'completed' && (
                      <button onClick={() => mockDb.updateRide(activeRide.id, { status: 'paid' })} className="w-full bg-green-500 text-white font-black py-4 rounded-2xl shadow-xl">BIXI $15.00</button>
                    )}
                    {activeRide.status === 'requested' && (
                      <button onClick={() => mockDb.updateRide(activeRide.id, { status: 'cancelled' })} className="text-red-500 font-bold text-xs mt-2 underline">Jooji dalabka</button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div>
                {!activeRide ? (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="text-xl font-black text-blue-900 tracking-tighter uppercase">Dalabaadka</h2>
                      <span className="bg-yellow-400 text-[10px] font-black px-2 py-1 rounded-full text-blue-900">{requests.length} CUSUB</span>
                    </div>
                    <div className="space-y-3 max-h-48 overflow-y-auto no-scrollbar">
                      {requests.length === 0 ? (
                        <p className="text-center py-8 text-gray-400 text-xs italic">Ma jiraan dalabaad hadda...</p>
                      ) : (
                        requests.map(r => (
                          <div key={r.id} className="p-4 bg-gray-50 rounded-2xl border flex items-center justify-between">
                            <div>
                              <p className="text-xs font-black text-gray-800">$15.00 (7 min)</p>
                              <p className="text-[10px] text-gray-400">Jabuuti City • 2.4 km</p>
                            </div>
                            <button onClick={() => mockDb.updateRide(r.id, { status: 'accepted', driverId: user.uid })} className="bg-blue-600 text-white text-[10px] font-black px-4 py-2 rounded-xl">AQBAL</button>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <h3 className="font-black text-blue-900 uppercase mb-4 tracking-tighter">Safarka hadda socda</h3>
                    <div className="bg-blue-50 p-4 rounded-2xl mb-4 text-xs font-bold text-blue-700">Macaamiilka u tag oo u gee meesha uu doonayo.</div>
                    {activeRide.status === 'accepted' ? (
                      <button onClick={() => mockDb.updateRide(activeRide.id, { status: 'completed' })} className="w-full bg-blue-600 text-white font-black py-4 rounded-2xl">DHAMEYSTIR SAFARKA</button>
                    ) : (
                      <p className="text-xs text-yellow-600 font-bold italic animate-pulse">Lacag bixin ayaa la sugayaa...</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* NAV BAR */}
      <nav className="bg-white border-t px-8 py-4 flex justify-around items-center">
        <button className="text-blue-600 flex flex-col items-center gap-1 group">
          <i className="fa fa-home text-lg group-hover:scale-110 transition"></i>
          <span className="text-[9px] font-black tracking-widest uppercase">Hoyga</span>
        </button>
        <button className="text-gray-300 flex flex-col items-center gap-1 group hover:text-blue-400 transition">
          <i className="fa fa-history text-lg group-hover:scale-110 transition"></i>
          <span className="text-[9px] font-black tracking-widest uppercase">Taariikh</span>
        </button>
        <button onClick={logout} className="text-gray-300 flex flex-col items-center gap-1 group hover:text-red-400 transition">
          <i className="fa fa-sign-out-alt text-lg group-hover:scale-110 transition"></i>
          <span className="text-[9px] font-black tracking-widest uppercase">Kabax</span>
        </button>
      </nav>

      {/* AI ASSISTANT */}
      <GeminiAssistant />
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
