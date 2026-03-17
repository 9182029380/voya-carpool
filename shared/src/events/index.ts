// ─────────────────────────────────────────────────────────────
//  VOYA CARPOOL — Shared Event Interfaces
// ─────────────────────────────────────────────────────────────

export interface BaseEvent {
  eventId: string;
  eventType: string;
  timestamp: string;
  version: string;
}

// ── Employee Events ──────────────────────────────────────────
export interface EmployeeRegisteredEvent extends BaseEvent {
  payload: {
    empId: string;
    name: string;
    email: string;
    department: string;
    officeLocation: string;
    homeLocation: string;
    phone: string;
  };
}

// ── Ride Events ──────────────────────────────────────────────
export interface RouteInfo {
  from: string;
  to: string;
  fromCoords?: { lat: number; lng: number };
  toCoords?: { lat: number; lng: number };
  waypoints?: string[];
  estimatedDistanceKm?: number;
}

export interface RideOfferedEvent extends BaseEvent {
  payload: {
    rideId: string;
    offeredBy: string;  // empId
    vehicleType: 'CAR' | 'BIKE';
    vehicleNumber: string;
    route: RouteInfo;
    departureTime: string;
    availableSeats: number;
    notes?: string;
  };
}

export interface RideUpdatedEvent extends BaseEvent {
  payload: {
    rideId: string;
    availableSeats: number;
    status: RideStatus;
  };
}

export type RideStatus = 'OPEN' | 'FULL' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
export type VehicleType = 'CAR' | 'BIKE';

// ── Booking Events ───────────────────────────────────────────
export interface BookingRequestedEvent extends BaseEvent {
  payload: {
    bookingId: string;
    rideId: string;
    bookerEmpId: string;
    offererEmpId: string;
    seatsRequested: number;
    pickupPoint?: string;
  };
}

export interface BookingConfirmedEvent extends BaseEvent {
  payload: {
    bookingId: string;
    rideId: string;
    bookerEmpId: string;
    offererEmpId: string;
    confirmedSeats: number;
    departureTime: string;
    route: RouteInfo;
  };
}

// ── Match Events (Kafka Streams) ─────────────────────────────
export interface RideMatchFoundEvent extends BaseEvent {
  payload: {
    rideId: string;
    offererEmpId: string;
    matchedEmpId: string;
    matchScore: number;
    commonRoute: string;
    rideDetails: {
      vehicleType: VehicleType;
      departureTime: string;
      availableSeats: number;
    };
  };
}

// ── Notification Events ──────────────────────────────────────
export interface NotificationEvent extends BaseEvent {
  payload: {
    recipientEmpId: string;
    recipientEmail: string;
    subject: string;
    message: string;
    type: 'BOOKING_REQUEST' | 'BOOKING_CONFIRMED' | 'RIDE_MATCH' | 'RIDE_CANCELLED' | 'GENERAL';
    metadata?: Record<string, unknown>;
  };
}
