-- MySQL initialization for Voya Carpool Bookings

CREATE DATABASE IF NOT EXISTS voya_bookings;
USE voya_bookings;

CREATE TABLE IF NOT EXISTS bookings (
  id           VARCHAR(36)  PRIMARY KEY,
  ride_id      VARCHAR(36)  NOT NULL,
  booker_emp_id VARCHAR(20) NOT NULL,
  offerer_emp_id VARCHAR(20) NOT NULL,
  status       ENUM('PENDING','CONFIRMED','CANCELLED','COMPLETED') DEFAULT 'PENDING',
  pickup_point VARCHAR(255),
  seats_booked INT DEFAULT 1,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ride_id (ride_id),
  INDEX idx_booker (booker_emp_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS booking_audit (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  booking_id   VARCHAR(36)  NOT NULL,
  event_type   VARCHAR(50)  NOT NULL,
  event_data   JSON,
  kafka_topic  VARCHAR(100),
  kafka_offset BIGINT,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_booking_id (booking_id)
);

CREATE TABLE IF NOT EXISTS ride_match_log (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  ride_id      VARCHAR(36)  NOT NULL,
  emp_id       VARCHAR(20)  NOT NULL,
  match_score  DECIMAL(5,2),
  route_from   VARCHAR(255),
  route_to     VARCHAR(255),
  matched_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ride_emp (ride_id, emp_id)
);
