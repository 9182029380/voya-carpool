// ─────────────────────────────────────────────────────────────
//  VOYA CARPOOL — Kafka Topics & Consumer Groups
// ─────────────────────────────────────────────────────────────

export const KAFKA_TOPICS = {
  // Employee events
  EMPLOYEE_REGISTERED: 'voya.employee.registered',
  EMPLOYEE_UPDATED: 'voya.employee.updated',

  // Ride events
  RIDE_OFFERED: 'voya.ride.offered',
  RIDE_UPDATED: 'voya.ride.updated',
  RIDE_CANCELLED: 'voya.ride.cancelled',
  RIDE_COMPLETED: 'voya.ride.completed',

  // Booking events
  BOOKING_REQUESTED: 'voya.booking.requested',
  BOOKING_CONFIRMED: 'voya.booking.confirmed',
  BOOKING_CANCELLED: 'voya.booking.cancelled',
  BOOKING_COMPLETED: 'voya.booking.completed',

  // Match / Stream events
  RIDE_MATCH_FOUND: 'voya.ride.match.found',
  RIDE_SEAT_UPDATED: 'voya.ride.seat.updated',

  // Notification events
  NOTIFICATION_EMAIL: 'voya.notification.email',
  NOTIFICATION_PUSH: 'voya.notification.push',
} as const;

export const KAFKA_CONSUMER_GROUPS = {
  EMPLOYEE_SERVICE: 'voya-employee-service-group',
  RIDE_SERVICE: 'voya-ride-service-group',
  BOOKING_SERVICE: 'voya-booking-service-group',
  NOTIFICATION_SERVICE: 'voya-notification-service-group',
  STREAM_PROCESSOR: 'voya-stream-processor-group',
} as const;
