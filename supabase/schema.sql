-- ====================================================================
-- ShuleRide: Kenyan School Transport & Student Boarding Tracker
-- Multi-Tenant PostgreSQL / Supabase Schema
-- ====================================================================

-- 1. Custom Types / Enums
CREATE TYPE transport_fee_status_enum AS ENUM ('PAID', 'PARTIAL', 'ARREARS');
CREATE TYPE trip_type_enum AS ENUM ('MORNING_PICKUP', 'MORNING_SCHOOL_ARRIVAL', 'EVENING_BOARDING', 'EVENING_DROPOFF');
CREATE TYPE trip_status_enum AS ENUM ('ACTIVE', 'COMPLETED');
CREATE TYPE scan_action_enum AS ENUM ('BOARDED', 'ALIGHTED');
CREATE TYPE verification_method_enum AS ENUM ('QR_SCAN', 'NFC_TAP', 'MANUAL_ROSTER');
CREATE TYPE sms_status_enum AS ENUM ('PENDING', 'SENT', 'FAILED');

-- 2. Schools Table
CREATE TABLE IF NOT EXISTS schools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    paybill_number VARCHAR(50),
    sms_balance INTEGER NOT NULL DEFAULT 500,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Buses Table
CREATE TABLE IF NOT EXISTS buses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    plate_number VARCHAR(20) NOT NULL,
    route_name VARCHAR(255) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 30,
    assistant_name VARCHAR(255) NOT NULL,
    assistant_phone VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_buses_school_id ON buses(school_id);

-- 4. Students Table
CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    bus_id UUID REFERENCES buses(id) ON DELETE SET NULL,
    adm_number VARCHAR(50) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    grade VARCHAR(50) NOT NULL,
    pickup_stage VARCHAR(255) NOT NULL DEFAULT 'Stage 1: School Gate',
    parent_name VARCHAR(255) NOT NULL,
    parent_phone VARCHAR(50) NOT NULL,
    qr_token VARCHAR(100) NOT NULL UNIQUE,
    transport_fee_status transport_fee_status_enum NOT NULL DEFAULT 'PAID',
    photo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_adm_per_school UNIQUE (school_id, adm_number)
);

CREATE INDEX IF NOT EXISTS idx_students_school_id ON students(school_id);
CREATE INDEX IF NOT EXISTS idx_students_bus_id ON students(bus_id);
CREATE INDEX IF NOT EXISTS idx_students_pickup_stage ON students(pickup_stage);
CREATE INDEX IF NOT EXISTS idx_students_qr_token ON students(qr_token);

-- 5. Trips Table
CREATE TABLE IF NOT EXISTS trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    bus_id UUID NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
    trip_type trip_type_enum NOT NULL,
    status trip_status_enum NOT NULL DEFAULT 'ACTIVE',
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_trips_school_id ON trips(school_id);
CREATE INDEX IF NOT EXISTS idx_trips_bus_id ON trips(bus_id);
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status);

-- 6. Scan Logs Table
CREATE TABLE IF NOT EXISTS scan_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    action scan_action_enum NOT NULL,
    verification_method verification_method_enum NOT NULL DEFAULT 'QR_SCAN',
    scanned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    gps_lat DOUBLE PRECISION,
    gps_lng DOUBLE PRECISION,
    sms_sent_status sms_status_enum NOT NULL DEFAULT 'PENDING',
    sms_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_scan_logs_trip_id ON scan_logs(trip_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_student_id ON scan_logs(student_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_verification_method ON scan_logs(verification_method);
CREATE INDEX IF NOT EXISTS idx_scan_logs_scanned_at ON scan_logs(scanned_at);

-- 7. Row Level Security
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_logs ENABLE ROW LEVEL SECURITY;
