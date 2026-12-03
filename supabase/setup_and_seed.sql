-- ====================================================================
-- ShuleRide: Kenyan School Transport & Student Boarding Tracker
-- Clean Supabase Setup & Seed Script
-- ====================================================================

-- 1. Reset existing tables cleanly
DROP TABLE IF EXISTS scan_logs CASCADE;
DROP TABLE IF EXISTS trips CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS buses CASCADE;
DROP TABLE IF EXISTS schools CASCADE;

-- 2. Create Tables
CREATE TABLE schools (
    id TEXT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    paybill_number VARCHAR(50),
    sms_balance INTEGER NOT NULL DEFAULT 500,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    address VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE buses (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    plate_number VARCHAR(20) NOT NULL,
    route_name VARCHAR(255) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 30,
    assistant_name VARCHAR(255) NOT NULL,
    assistant_phone VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_buses_school_id ON buses(school_id);

CREATE TABLE students (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    bus_id TEXT REFERENCES buses(id) ON DELETE SET NULL,
    adm_number VARCHAR(50) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    grade VARCHAR(50) NOT NULL,
    pickup_stage VARCHAR(255) NOT NULL DEFAULT 'Stage 1: School Gate',
    parent_name VARCHAR(255) NOT NULL,
    parent_phone VARCHAR(50) NOT NULL,
    qr_token VARCHAR(100) NOT NULL UNIQUE,
    transport_fee_status VARCHAR(50) NOT NULL DEFAULT 'PAID',
    photo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_adm_per_school UNIQUE (school_id, adm_number)
);

CREATE INDEX idx_students_school_id ON students(school_id);
CREATE INDEX idx_students_bus_id ON students(bus_id);
CREATE INDEX idx_students_pickup_stage ON students(pickup_stage);
CREATE INDEX idx_students_qr_token ON students(qr_token);

CREATE TABLE trips (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    bus_id TEXT NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
    trip_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMPTZ
);

CREATE INDEX idx_trips_school_id ON trips(school_id);
CREATE INDEX idx_trips_bus_id ON trips(bus_id);
CREATE INDEX idx_trips_status ON trips(status);

CREATE TABLE scan_logs (
    id TEXT PRIMARY KEY,
    client_uuid TEXT UNIQUE,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    verification_method VARCHAR(50) NOT NULL DEFAULT 'QR_SCAN',
    scanned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    gps_lat DOUBLE PRECISION,
    gps_lng DOUBLE PRECISION,
    sms_sent_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    sms_message TEXT
);

CREATE INDEX idx_scan_logs_trip_id ON scan_logs(trip_id);
CREATE INDEX idx_scan_logs_student_id ON scan_logs(student_id);
CREATE INDEX idx_scan_logs_verification_method ON scan_logs(verification_method);
CREATE INDEX idx_scan_logs_scanned_at ON scan_logs(scanned_at);

-- 3. Row Level Security (RLS)
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_schools" ON schools FOR ALL USING (true);
CREATE POLICY "public_buses" ON buses FOR ALL USING (true);
CREATE POLICY "public_students" ON students FOR ALL USING (true);
CREATE POLICY "public_trips" ON trips FOR ALL USING (true);
CREATE POLICY "public_scan_logs" ON scan_logs FOR ALL USING (true);

-- 4. Insert School Tenant
INSERT INTO schools (id, name, paybill_number, sms_balance, latitude, longitude, address)
VALUES ('juja-prep-academy', 'Juja Preparatory Academy', '247247', 1450, -1.1025, 37.0145, 'Juja, Kiambu County');

-- 5. Insert Buses
INSERT INTO buses (id, school_id, plate_number, route_name, capacity, assistant_name, assistant_phone)
VALUES
('bus-thika-ruiru-01', 'juja-prep-academy', 'KDD 450Y', 'Thika Road - Ruiru - Juja Route', 33, 'Wanjiku Mwangi (Conductor)', '+254712345678'),
('bus-kiambu-kasarani-02', 'juja-prep-academy', 'KCT 892M', 'Kiambu Road - Kasarani Express Route', 29, 'Otieno Juma (Conductor)', '+254722987654');

-- 6. Insert 10 Seeded Students with Pickup Stages
INSERT INTO students (id, school_id, bus_id, adm_number, full_name, grade, pickup_stage, parent_name, parent_phone, qr_token, transport_fee_status, photo_url)
VALUES
('stu-001', 'juja-prep-academy', 'bus-thika-ruiru-01', 'JPA-2024-001', 'Kevin Kamau Mwangi', 'Grade 4 East', 'Stage 1: Ruiru Bypass Junction', 'Faith Mwangi', '+254711223344', 'QR-JPA-001-KMM', 'PAID', 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=250&h=250&fit=crop'),
('stu-002', 'juja-prep-academy', 'bus-thika-ruiru-01', 'JPA-2024-002', 'Amina Wangari Hassan', 'Grade 3 North', 'Stage 1: Ruiru Bypass Junction', 'Hassan Omar', '+254722334455', 'QR-JPA-002-AWH', 'PAID', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=250&h=250&fit=crop'),
('stu-003', 'juja-prep-academy', 'bus-thika-ruiru-01', 'JPA-2024-003', 'Brian Kiprop Cheruiyot', 'Grade 5 West', 'Stage 2: Kimbo Stage', 'Daniel Cheruiyot', '+254733445566', 'QR-JPA-003-BKC', 'PARTIAL', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=250&h=250&fit=crop'),
('stu-004', 'juja-prep-academy', 'bus-thika-ruiru-01', 'JPA-2024-004', 'Zawadi Wambui Njeri', 'Grade 2 South', 'Stage 2: Kimbo Stage', 'Grace Njeri', '+254799556677', 'QR-JPA-004-ZWN', 'ARREARS', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=250&h=250&fit=crop'),
('stu-005', 'juja-prep-academy', 'bus-thika-ruiru-01', 'JPA-2024-005', 'Ian Baraka Otieno', 'Grade 6 Blue', 'Stage 3: Toll Station', 'Peter Otieno', '+254701234567', 'QR-JPA-005-IBO', 'PAID', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&h=250&fit=crop'),
('stu-006', 'juja-prep-academy', 'bus-thika-ruiru-01', 'JPA-2024-006', 'Precious Muthoni Kariuki', 'PP2 Yellow', 'Stage 4: Juja Flyover', 'Beatrice Kariuki', '+254714567890', 'QR-JPA-006-PMK', 'PAID', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=250&h=250&fit=crop'),
('stu-007', 'juja-prep-academy', 'bus-kiambu-kasarani-02', 'JPA-2024-007', 'Emmanuel Kibet Koech', 'Grade 4 Red', 'Stage 1: Ridgeways Mall', 'Hillary Koech', '+254728901234', 'QR-JPA-007-EKK', 'PAID', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=250&h=250&fit=crop'),
('stu-008', 'juja-prep-academy', 'bus-kiambu-kasarani-02', 'JPA-2024-008', 'Stacy Akinyi Odhiambo', 'Grade 1 Green', 'Stage 2: Kasarani Seasons', 'Cynthia Odhiambo', '+254790123456', 'QR-JPA-008-SAO', 'PARTIAL', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=250&h=250&fit=crop'),
('stu-009', 'juja-prep-academy', 'bus-kiambu-kasarani-02', 'JPA-2024-009', 'Trevor Kiptoo Korir', 'Grade 5 East', 'Stage 2: Kasarani Seasons', 'Victor Korir', '+254718293041', 'QR-JPA-009-TKK', 'PAID', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&h=250&fit=crop'),
('stu-010', 'juja-prep-academy', 'bus-kiambu-kasarani-02', 'JPA-2024-010', 'Shanice Makena Mutua', 'Grade 3 Blue', 'Stage 3: Clayworks Roundabout', 'Mercy Mutua', '+254110345678', 'QR-JPA-010-SMM', 'ARREARS', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&h=250&fit=crop');

-- 7. Insert Historical and Active Trips
INSERT INTO trips (id, school_id, bus_id, trip_type, status, started_at, ended_at)
VALUES
('trip-history-day1', 'juja-prep-academy', 'bus-thika-ruiru-01', 'MORNING_PICKUP', 'COMPLETED', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '1 hour'),
('trip-history-day2', 'juja-prep-academy', 'bus-thika-ruiru-01', 'MORNING_PICKUP', 'COMPLETED', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '1 hour'),
('trip-morning-today-01', 'juja-prep-academy', 'bus-thika-ruiru-01', 'MORNING_PICKUP', 'ACTIVE', NOW() - INTERVAL '45 minutes', NULL);

-- 8. Insert Scan Logs
INSERT INTO scan_logs (id, trip_id, student_id, action, verification_method, scanned_at, gps_lat, gps_lng, sms_sent_status, sms_message)
VALUES
('scan-001', 'trip-history-day1', 'stu-004', 'BOARDED', 'MANUAL_ROSTER', NOW() - INTERVAL '2 days' + INTERVAL '15 minutes', -1.1345, 36.9741, 'SENT', 'ShuleRide Alert: Dear Grace Njeri, your child Zawadi Wambui Njeri (Adm: JPA-2024-004) has safely BOARDED School Bus KDD 450Y. (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)'),
('scan-002', 'trip-history-day2', 'stu-004', 'BOARDED', 'MANUAL_ROSTER', NOW() - INTERVAL '1 day' + INTERVAL '20 minutes', -1.1345, 36.9741, 'SENT', 'ShuleRide Alert: Dear Grace Njeri, your child Zawadi Wambui Njeri (Adm: JPA-2024-004) has safely BOARDED School Bus KDD 450Y. (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)'),
('scan-003', 'trip-morning-today-01', 'stu-004', 'BOARDED', 'MANUAL_ROSTER', NOW() - INTERVAL '20 minutes', -1.1345, 36.9741, 'SENT', 'ShuleRide Alert: Dear Grace Njeri, your child Zawadi Wambui Njeri (Adm: JPA-2024-004) has safely BOARDED School Bus KDD 450Y. (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)'),
('scan-004', 'trip-morning-today-01', 'stu-001', 'BOARDED', 'QR_SCAN', NOW() - INTERVAL '35 minutes', -1.1468, 36.9612, 'SENT', 'ShuleRide Alert: Dear Faith Mwangi, your child Kevin Kamau Mwangi (Adm: JPA-2024-001) has safely BOARDED School Bus KDD 450Y at 06:42 AM near Ruiru Bypass. Safe journey!'),
('scan-005', 'trip-morning-today-01', 'stu-002', 'BOARDED', 'QR_SCAN', NOW() - INTERVAL '25 minutes', -1.1345, 36.9741, 'SENT', 'ShuleRide Alert: Dear Hassan Omar, your child Amina Wangari Hassan (Adm: JPA-2024-002) has safely BOARDED School Bus KDD 450Y at 06:52 AM near Kimbo Stage. Safe journey!');

-- 9. Confirmation query
SELECT 'Database initialized & seeded successfully!' AS result;
