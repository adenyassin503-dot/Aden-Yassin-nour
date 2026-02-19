
export type UserRole = 'customer' | 'driver';

export interface User {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  wallet: number;
  avatar?: string;
}

export type RideStatus = 'requested' | 'accepted' | 'completed' | 'paid' | 'cancelled';

export interface Ride {
  id: string;
  customerId: string;
  driverId?: string;
  status: RideStatus;
  pickup: [number, number];
  drop: [number, number];
  fare: number;
  createdAt: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}
