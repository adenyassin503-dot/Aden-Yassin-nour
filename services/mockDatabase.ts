
import { User, Ride, UserRole, RideStatus } from '../types';

// Initial state
let users: User[] = [
  { uid: 'u1', name: 'John Customer', email: 'john@example.com', role: 'customer', wallet: 500 },
  { uid: 'u2', name: 'Abebe Driver', email: 'abebe@example.com', role: 'driver', wallet: 200 }
];

let rides: Ride[] = [];
let listeners: Function[] = [];

const notify = () => listeners.forEach(l => l());

export const mockDb = {
  subscribe: (callback: Function) => {
    listeners.push(callback);
    return () => {
      listeners = listeners.filter(l => l !== callback);
    };
  },

  getCurrentUser: (uid: string) => users.find(u => u.uid === uid),

  login: async (email: string): Promise<User | null> => {
    const user = users.find(u => u.email === email);
    return user || null;
  },

  register: async (name: string, email: string, role: UserRole): Promise<User> => {
    const newUser: User = {
      uid: Math.random().toString(36).substr(2, 9),
      name,
      email,
      role,
      wallet: 500
    };
    users.push(newUser);
    notify();
    return newUser;
  },

  createRide: (customerId: string, pickup: [number, number], drop: [number, number]) => {
    const newRide: Ride = {
      id: 'r' + Math.random().toString(36).substr(2, 5),
      customerId,
      status: 'requested',
      pickup,
      drop,
      fare: 15,
      createdAt: Date.now()
    };
    rides.push(newRide);
    notify();
    return newRide;
  },

  updateRideStatus: (rideId: string, status: RideStatus, driverId?: string) => {
    const ride = rides.find(r => r.id === rideId);
    if (ride) {
      ride.status = status;
      if (driverId) ride.driverId = driverId;
      notify();
    }
  },

  getRides: () => [...rides],
  
  getRequestedRides: () => rides.filter(r => r.status === 'requested'),

  getActiveRideForUser: (uid: string, role: UserRole) => {
    return rides.find(r => 
      role === 'customer' 
        ? (r.customerId === uid && r.status !== 'paid' && r.status !== 'cancelled')
        : (r.driverId === uid && r.status !== 'paid' && r.status !== 'cancelled')
    );
  }
};
