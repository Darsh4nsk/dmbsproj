CREATE DATABASE IF NOT EXISTS election_management;
USE election_management;

DROP TABLE IF EXISTS voter_registrations;
DROP TABLE IF EXISTS citizens;
DROP TABLE IF EXISTS polling_stations;
DROP TABLE IF EXISTS constituencies;

CREATE TABLE constituencies (
  constituency_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL
);

CREATE TABLE polling_stations (
  station_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(150) NOT NULL,
  constituency_id INT NOT NULL,
  CONSTRAINT fk_station_constituency
    FOREIGN KEY (constituency_id) REFERENCES constituencies(constituency_id)
);

CREATE TABLE citizens (
  citizen_id INT PRIMARY KEY AUTO_INCREMENT,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  dob DATE NOT NULL,
  gender VARCHAR(10) NOT NULL,
  aadhaar_no VARCHAR(20) NOT NULL UNIQUE,
  phone VARCHAR(15) NOT NULL,
  email VARCHAR(100),
  constituency_id INT NOT NULL,
  station_id INT NOT NULL,
  CONSTRAINT fk_citizen_constituency
    FOREIGN KEY (constituency_id) REFERENCES constituencies(constituency_id),
  CONSTRAINT fk_citizen_station
    FOREIGN KEY (station_id) REFERENCES polling_stations(station_id)
);

CREATE TABLE voter_registrations (
  voter_id INT PRIMARY KEY AUTO_INCREMENT,
  citizen_id INT NOT NULL UNIQUE,
  issue_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  CONSTRAINT fk_voter_citizen
    FOREIGN KEY (citizen_id) REFERENCES citizens(citizen_id)
      ON DELETE CASCADE
);

INSERT INTO constituencies (name, state) VALUES
  ('Vellore Urban', 'Tamil Nadu'),
  ('Katpadi Central', 'Tamil Nadu'),
  ('Gudiyatham Rural', 'Tamil Nadu'),
  ('Chennai South', 'Tamil Nadu'),
  ('Coimbatore North', 'Tamil Nadu'),
  ('Madurai Central', 'Tamil Nadu'),
  ('Salem West', 'Tamil Nadu'),
  ('Tiruchirappalli East', 'Tamil Nadu');

INSERT INTO polling_stations (name, location, constituency_id) VALUES
  ('Station A1', 'Anna Salai', 1),
  ('Station A2', 'Green Circle', 1),
  ('Station B1', 'Katpadi Main Road', 2),
  ('Station B2', 'Chittoor Bus Stand', 2),
  ('Station C1', 'Market Street', 3),
  ('Station C2', 'River View', 3),
  ('Station D1', 'T Nagar', 4),
  ('Station D2', 'Adyar Signal', 4),
  ('Station E1', 'Race Course Road', 5),
  ('Station E2', 'Peelamedu Junction', 5),
  ('Station F1', 'Periyar Bus Stand', 6),
  ('Station G1', 'Steel Plant Road', 7),
  ('Station H1', 'Srirangam South', 8);

INSERT INTO citizens
  (first_name, last_name, dob, gender, aadhaar_no, phone, email, constituency_id, station_id)
VALUES
  ('Aarav', 'Kumar', '2001-04-13', 'Male', '456712349876', '9876543210', 'aarav@example.com', 1, 1),
  ('Diya', 'Sharma', '2006-08-21', 'Female', '456712349877', '9123456780', 'diya@example.com', 2, 3),
  ('Varun', 'Raj', '1999-01-09', 'Male', '456712349878', '9988776655', 'varun@example.com', 3, 5),
  ('Meera', 'Nair', '1988-11-17', 'Female', '456712349879', '9090909090', 'meera@example.com', 1, 2),
  ('Kavin', 'Selvam', '1997-03-24', 'Male', '456712349880', '9345678123', 'kavin@example.com', 4, 7),
  ('Nila', 'Joseph', '2004-12-05', 'Female', '456712349881', '9456781234', 'nila@example.com', 5, 9),
  ('Rohit', 'Iyer', '1992-06-18', 'Male', '456712349882', '9567812345', 'rohit@example.com', 6, 11),
  ('Ananya', 'Das', '2008-09-14', 'Female', '456712349883', '9678123456', 'ananya@example.com', 7, 12),
  ('Sanjay', 'Menon', '1985-02-02', 'Male', '456712349884', '9781234567', 'sanjay@example.com', 8, 13);

INSERT INTO voter_registrations (citizen_id, issue_date, expiry_date)
SELECT citizen_id, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 10 YEAR)
FROM citizens
WHERE TIMESTAMPDIFF(YEAR, dob, CURDATE()) >= 18;
