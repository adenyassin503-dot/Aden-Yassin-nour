
import React, { useState, useEffect, useCallback } from 'react';
import { User, UserRole, Ride, RideStatus } from './types';
import { mockDb } from './services/mockDatabase';
import Map from './components/Map';
import GeminiAssistant from './components/GeminiAssistant';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'auth' | 'main'>('auth');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
  
  // App state
  const [pickup, setPickup] = useState<[number, number] | undefined>();
  const [drop, setDrop] = useState<[number, number] | undefined>();
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [nearbyRequests, setNearbyRequests] = useState<Ride[]>([]);

  // Sync state with mock DB
  useEffect(() => {
    const unsubscribe = mockDb.subscribe(() => {
      if (user) {
        const ride = mockDb.getActiveRideForUser(user.uid, user.role);
        setActiveRide(ride || null);
        
        if (user.role === 'driver') {
          setNearbyRequests(mockDb.getRequestedRides());
        }
      }
    });
    return unsubscribe;
  }, [user]);

  const handleAuth = async () => {
    if (authMode === 'login') {
      const loggedUser = await mockDb.login(email);
      if (loggedUser) {
        setUser(loggedUser);
        setView('main');
      } else {
        alert("Invalid credentials. For demo, try john@example.com or abebe@example.com");
      }
    } else {
      const newUser = await mockDb.register(name, email, role);
      setUser(newUser);
      setView('main');
    }
  };

  const handleLocationSelect = useCallback((latlng: [number, number]) => {
    if (!pickup) {
      setPickup(latlng);
    } else if (!drop) {
      setDrop(latlng);
    } else {
      // Reset if both are selected
      setPickup(latlng);
      setDrop(undefined);
    }
  }, [pickup, drop]);

  const requestRide = () => {
    if (!pickup || !drop || !user) return;
    mockDb.createRide(user.uid, pickup, drop);
  };

  const cancelRide = () => {
    if (activeRide) {
      mockDb.updateRideStatus(activeRide.id, 'cancelled');
      setPickup(undefined);
      setDrop(undefined);
    }
  };

  const acceptRide = (rideId: string) => {
    if (user) {
      mockDb.updateRideStatus(rideId, 'accepted', user.uid);
    }
  };

  const completeRide = () => {
    if (activeRide) {
      mockDb.updateRideStatus(activeRide.id, 'completed');
    }
  };

  const payRide = () => {
    if (activeRide) {
      mockDb.updateRideStatus(activeRide.id, 'paid');
      setPickup(undefined);
      setDrop(undefined);
      alert("Payment successful! Thank you for riding with DjiB.");
    }
  };

  if (view === 'auth') {
    return (
      <div className="min-h-screen bg-blue-600 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 transform transition-all">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-yellow-400 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg">
              <i className="fa fa-car text-blue-800 text-4xl"></i>
            </div>
            <h1 className="text-3xl font-extrabold text-blue-900 tracking-tight">DjiB Taxi</h1>
            <p className="text-gray-500 mt-2">Fast, Safe & Smart</p>
          </div>

          <div className="space-y-4">
            {authMode === 'register' && (
              <div className="relative">
                <i className="fa fa-user absolute left-4 top-4 text-gray-400"></i>
                <input 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition" 
                  placeholder="Full Name" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                />
              </div>
            )}
            <div className="relative">
              <i className="fa fa-envelope absolute left-4 top-4 text-gray-400"></i>
              <input 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition" 
                placeholder="Email Address" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
              />
            </div>
            <div className="relative">
              <i className="fa fa-lock absolute left-4 top-4 text-gray-400"></i>
              <input 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition" 
                type="password" 
                placeholder="Password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
              />
            </div>

            {authMode === 'register' && (
              <div className="flex gap-4 p-1 bg-gray-100 rounded-xl">
                <button 
                  onClick={() => setRole('customer')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${role === 'customer' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}
                >
                  Customer
                </button>
                <button 
                  onClick={() => setRole('driver')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${role === 'driver' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}
                >
                  Driver
                </button>
              </div>
            )}

            <button 
              onClick={handleAuth}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-blue-900 font-bold py-4 rounded-xl shadow-lg transition transform active:scale-95"
            >
              {authMode === 'login' ? 'Login' : 'Join DjiB Taxi'}
            </button>

            <button className="w-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition">
              <i className="fa-brands fa-google text-red-500"></i>
              Continue with Google
            </button>
          </div>

          <p className="mt-8 text-center text-gray-600 text-sm">
            {authMode === 'login' ? "Don't have an account?" : "Already have an account?"}
            <button 
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="text-blue-600 font-bold ml-2 underline"
            >
              {authMode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="bg-white px-6 py-4 flex justify-between items-center shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-400 p-2 rounded-lg">
            <i className="fa fa-car text-blue-900"></i>
          </div>
          <span className="font-bold text-xl text-blue-900">DjiB Taxi</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs font-semibold text-gray-400 uppercase">Wallet</p>
            <p className="text-sm font-bold text-green-600">${user?.wallet.toFixed(2)}</p>
          </div>
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
            <img src={`https://picsum.photos/seed/${user?.uid}/100`} alt="Avatar" />
          </div>
        </div>
      </header>

      {/* Map View */}
      <main className="flex-1 relative overflow-hidden">
        <Map 
          onLocationSelect={handleLocationSelect} 
          pickup={pickup || activeRide?.pickup} 
          drop={drop || activeRide?.drop}
        />

        {/* Bottom Panel */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-20">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all duration-300">
            {user?.role === 'customer' ? (
              <div className="p-6">
                {!activeRide ? (
                  <>
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Where to?</h2>
                    <div className="space-y-3 mb-6">
                      <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <i className="fa fa-circle text-blue-500 text-[10px]"></i>
                        <span className={`text-sm flex-1 ${pickup ? 'text-gray-800' : 'text-gray-400'}`}>
                          {pickup ? `${pickup[0].toFixed(4)}, ${pickup[1].toFixed(4)}` : 'Tap map for Pickup'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <i className="fa fa-square text-red-500 text-[10px]"></i>
                        <span className={`text-sm flex-1 ${drop ? 'text-gray-800' : 'text-gray-400'}`}>
                          {drop ? `${drop[0].toFixed(4)}, ${drop[1].toFixed(4)}` : 'Tap map for Drop-off'}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={requestRide}
                      disabled={!pickup || !drop}
                      className={`w-full py-4 rounded-2xl font-bold shadow-lg transition flex items-center justify-center gap-3 ${
                        pickup && drop ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <i className="fa fa-paper-plane"></i>
                      Confirm Ride - $15.00
                    </button>
                  </>
                ) : (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto flex items-center justify-center mb-4">
                      {activeRide.status === 'requested' ? (
                        <i className="fa fa-spinner fa-spin text-blue-600 text-2xl"></i>
                      ) : (
                        <i className="fa fa-car-side text-blue-600 text-2xl"></i>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 capitalize">
                      {activeRide.status === 'requested' ? 'Finding your Driver...' : `Ride ${activeRide.status}`}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1 mb-6">
                      {activeRide.status === 'requested' ? 'Sending requests to nearby drivers.' : 'Your driver is on the way!'}
                    </p>

                    {activeRide.status === 'completed' ? (
                      <button 
                        onClick={payRide}
                        className="w-full bg-green-500 text-white font-bold py-4 rounded-2xl shadow-lg hover:bg-green-600 transition"
                      >
                        Pay $15.00 Now
                      </button>
                    ) : (
                      <button 
                        onClick={cancelRide}
                        className="text-red-500 font-semibold text-sm hover:underline"
                      >
                        Cancel Ride
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="p-6">
                {!activeRide ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-bold text-gray-800">New Requests</h2>
                      <span className="bg-blue-100 text-blue-600 text-xs px-2 py-1 rounded-full font-bold">
                        {nearbyRequests.length} Online
                      </span>
                    </div>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {nearbyRequests.length === 0 ? (
                        <div className="text-center py-10 text-gray-400">
                          <i className="fa fa-search text-3xl mb-2 opacity-20"></i>
                          <p>Waiting for new rides...</p>
                        </div>
                      ) : (
                        nearbyRequests.map(r => (
                          <div key={r.id} className="bg-gray-50 border border-gray-100 rounded-2xl p-4 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center">
                                <i className="fa fa-user text-blue-900"></i>
                              </div>
                              <div>
                                <p className="font-bold text-gray-800">$15.00</p>
                                <p className="text-xs text-gray-500">2.4km away • 8 min</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => acceptRide(r.id)}
                              className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-blue-700 transition"
                            >
                              Accept
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <h3 className="text-lg font-bold text-gray-800 mb-2">Ongoing Ride</h3>
                    <div className="flex items-center justify-center gap-4 mb-6">
                      <div className="text-center">
                        <div className="w-12 h-12 bg-gray-100 rounded-full mx-auto flex items-center justify-center border">
                          <i className="fa fa-user text-gray-500"></i>
                        </div>
                        <p className="text-[10px] mt-1 font-bold">CUSTOMER</p>
                      </div>
                      <div className="h-[1px] w-12 bg-blue-200"></div>
                      <div className="text-center">
                        <div className="w-12 h-12 bg-blue-600 rounded-full mx-auto flex items-center justify-center">
                          <i className="fa fa-car text-white"></i>
                        </div>
                        <p className="text-[10px] mt-1 font-bold">YOU</p>
                      </div>
                    </div>
                    {activeRide.status === 'accepted' ? (
                      <button 
                        onClick={completeRide}
                        className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-lg hover:bg-blue-700 transition"
                      >
                        Finish Ride
                      </button>
                    ) : (
                      <div className="bg-yellow-50 text-yellow-700 p-3 rounded-xl text-sm font-medium">
                        Waiting for customer payment...
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Navigation */}
      <nav className="bg-white border-t border-gray-100 px-8 py-4 flex justify-around items-center">
        <button className="flex flex-col items-center gap-1 text-blue-600 group">
          <i className="fa fa-compass text-xl group-hover:scale-110 transition"></i>
          <span className="text-[10px] font-bold">EXPLORE</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-gray-400 hover:text-blue-600 transition group">
          <i className="fa fa-history text-xl group-hover:scale-110 transition"></i>
          <span className="text-[10px] font-bold">HISTORY</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-gray-400 hover:text-blue-600 transition group">
          <i className="fa fa-bell text-xl group-hover:scale-110 transition"></i>
          <span className="text-[10px] font-bold">ALERTS</span>
        </button>
        <button 
          onClick={() => setView('auth')}
          className="flex flex-col items-center gap-1 text-gray-400 hover:text-red-600 transition group"
        >
          <i className="fa fa-sign-out-alt text-xl group-hover:scale-110 transition"></i>
          <span className="text-[10px] font-bold">LOGOUT</span>
        </button>
      </nav>

      <GeminiAssistant />
    </div>
  );
};

export default App;
