CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL, -- 'officer' or 'member'
    license_plate VARCHAR(20) -- null for officers
);

CREATE TABLE rules (
    id SERIAL PRIMARY KEY,
    version INT UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    base_expired_meter NUMERIC NOT NULL,
    base_no_parking NUMERIC NOT NULL,
    base_blocking_hydrant NUMERIC NOT NULL,
    base_disabled_spot NUMERIC NOT NULL,
    time_multiplier_day NUMERIC NOT NULL,
    time_multiplier_night NUMERIC NOT NULL,
    repeat_multiplier_0 NUMERIC NOT NULL,
    repeat_multiplier_1 NUMERIC NOT NULL,
    repeat_multiplier_2_plus NUMERIC NOT NULL
);

CREATE TABLE violations (
    id SERIAL PRIMARY KEY,
    license_plate VARCHAR(20) NOT NULL,
    violation_type VARCHAR(50) NOT NULL,
    location VARCHAR(255) NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    photo_url TEXT,
    rule_version INT REFERENCES rules(version),
    base_amount NUMERIC NOT NULL,
    time_multiplier NUMERIC NOT NULL,
    repeat_multiplier NUMERIC NOT NULL,
    fine_amount NUMERIC NOT NULL
);

CREATE TABLE invoices (
    id VARCHAR(50) PRIMARY KEY, -- e.g. INV-1234
    violation_id INT REFERENCES violations(id) NOT NULL,
    amount NUMERIC NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'UNPAID', -- UNPAID, PAID
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    invoice_id VARCHAR(50) REFERENCES invoices(id) NOT NULL,
    amount NUMERIC NOT NULL,
    status VARCHAR(20) NOT NULL, -- SUCCESS, FAILED
    transaction_id VARCHAR(100), -- from payment provider
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert initial rules based on assignment
INSERT INTO rules (
    version,
    base_expired_meter,
    base_no_parking,
    base_blocking_hydrant,
    base_disabled_spot,
    time_multiplier_day,
    time_multiplier_night,
    repeat_multiplier_0,
    repeat_multiplier_1,
    repeat_multiplier_2_plus
) VALUES (
    1,
    50000,
    150000,
    250000,
    500000,
    1.0,
    1.5,
    1.0,
    1.5,
    2.0
);

-- Insert sample users
INSERT INTO users (username, password, role) VALUES ('officer1', 'pass123', 'officer');
INSERT INTO users (username, password, role, license_plate) VALUES ('member1', 'pass123', 'member', 'B1234XYZ');
INSERT INTO users (username, password, role, license_plate) VALUES ('member2', 'pass123', 'member', 'D5678ABC');
