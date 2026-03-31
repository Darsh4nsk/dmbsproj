const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

function calculateCoverage(eligibleCitizens, registeredVoters) {
  if (!eligibleCitizens) {
    return "0%";
  }

  return `${((registeredVoters / eligibleCitizens) * 100).toFixed(2)}%`;
}

function buildCitizenPayload(body) {
  return [
    body.first_name,
    body.last_name,
    body.dob,
    body.gender,
    body.aadhaar_no,
    body.phone,
    body.email || null,
    body.constituency_id,
    body.station_id,
  ];
}

app.get("/api/health", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    response.json({ message: "Server and database are connected." });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.get("/api/constituencies", async (_request, response) => {
  try {
    const [rows] = await pool.query(
      "SELECT constituency_id, name, state FROM constituencies ORDER BY name"
    );
    response.json({ records: rows });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.get("/api/stations", async (_request, response) => {
  try {
    const [rows] = await pool.query(
      `SELECT station_id, name, location, constituency_id
       FROM polling_stations
       ORDER BY name`
    );
    response.json({ records: rows });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.get("/api/citizens", async (request, response) => {
  try {
    const search = request.query.search ? `%${request.query.search}%` : null;
    const query = `
      SELECT
        c.citizen_id,
        c.first_name,
        c.last_name,
        DATE_FORMAT(c.dob, '%Y-%m-%d') AS dob,
        c.gender,
        c.aadhaar_no,
        c.phone,
        c.email,
        c.constituency_id,
        c.station_id,
        TIMESTAMPDIFF(YEAR, c.dob, CURDATE()) AS age,
        con.name AS constituency_name,
        ps.name AS station_name,
        vr.voter_id
      FROM citizens c
      INNER JOIN constituencies con ON con.constituency_id = c.constituency_id
      INNER JOIN polling_stations ps ON ps.station_id = c.station_id
      LEFT JOIN voter_registrations vr ON vr.citizen_id = c.citizen_id
      WHERE (? IS NULL
        OR c.first_name LIKE ?
        OR c.last_name LIKE ?
        OR c.phone LIKE ?
        OR c.aadhaar_no LIKE ?)
      ORDER BY c.citizen_id
    `;

    const [rows] = await pool.query(query, [search, search, search, search, search]);
    response.json({ records: rows });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.get("/api/citizens/first", async (_request, response) => {
  try {
    const [rows] = await pool.query(
      "SELECT citizen_id FROM citizens ORDER BY citizen_id ASC LIMIT 1"
    );
    if (!rows.length) {
      return response.status(404).json({ message: "No records available." });
    }
    response.json({ record: rows[0] });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.get("/api/citizens/last", async (_request, response) => {
  try {
    const [rows] = await pool.query(
      "SELECT citizen_id FROM citizens ORDER BY citizen_id DESC LIMIT 1"
    );
    if (!rows.length) {
      return response.status(404).json({ message: "No records available." });
    }
    response.json({ record: rows[0] });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.post("/api/citizens", async (request, response) => {
  try {
    const {
      citizen_id,
      first_name,
      last_name,
      dob,
      aadhaar_no,
      phone,
      constituency_id,
      station_id,
    } = request.body;

    if (!first_name || !last_name || !dob || !aadhaar_no || !phone || !constituency_id || !station_id) {
      return response.status(400).json({ message: "Please fill all required fields." });
    }

    const columns = citizen_id
      ? "(citizen_id, first_name, last_name, dob, gender, aadhaar_no, phone, email, constituency_id, station_id)"
      : "(first_name, last_name, dob, gender, aadhaar_no, phone, email, constituency_id, station_id)";

    const placeholders = citizen_id
      ? "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      : "(?, ?, ?, ?, ?, ?, ?, ?, ?)";

    const payload = citizen_id
      ? [citizen_id, ...buildCitizenPayload(request.body)]
      : buildCitizenPayload(request.body);

    const [result] = await pool.query(
      `INSERT INTO citizens ${columns} VALUES ${placeholders}`,
      payload
    );

    const finalCitizenId = citizen_id || result.insertId;

    await pool.query(
      `INSERT INTO voter_registrations (citizen_id, issue_date, expiry_date)
       SELECT ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 10 YEAR)
       WHERE TIMESTAMPDIFF(YEAR, ?, CURDATE()) >= 18
       AND NOT EXISTS (
         SELECT 1 FROM voter_registrations WHERE citizen_id = ?
       )`,
      [finalCitizenId, dob, finalCitizenId]
    );

    response.status(201).json({ message: "Citizen created successfully." });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.put("/api/citizens/:id", async (request, response) => {
  try {
    const citizenId = request.params.id;

    await pool.query(
      `UPDATE citizens
       SET first_name = ?, last_name = ?, dob = ?, gender = ?, aadhaar_no = ?,
           phone = ?, email = ?, constituency_id = ?, station_id = ?
       WHERE citizen_id = ?`,
      [...buildCitizenPayload(request.body), citizenId]
    );

    const [[citizen]] = await pool.query(
      `SELECT TIMESTAMPDIFF(YEAR, dob, CURDATE()) AS age
       FROM citizens
       WHERE citizen_id = ?`,
      [citizenId]
    );

    if (citizen?.age >= 18) {
      await pool.query(
        `INSERT INTO voter_registrations (citizen_id, issue_date, expiry_date)
         SELECT ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 10 YEAR)
         WHERE NOT EXISTS (
           SELECT 1 FROM voter_registrations WHERE citizen_id = ?
         )`,
        [citizenId, citizenId]
      );
    } else {
      await pool.query("DELETE FROM voter_registrations WHERE citizen_id = ?", [citizenId]);
    }

    response.json({ message: "Citizen updated successfully." });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.delete("/api/citizens/:id", async (request, response) => {
  try {
    const citizenId = request.params.id;
    await pool.query("DELETE FROM voter_registrations WHERE citizen_id = ?", [citizenId]);
    await pool.query("DELETE FROM citizens WHERE citizen_id = ?", [citizenId]);
    response.json({ message: "Citizen deleted successfully." });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.get("/api/reports/summary", async (_request, response) => {
  try {
    const [[counts]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM citizens) AS totalCitizens,
        (SELECT COUNT(*) FROM voter_registrations) AS registeredVoters,
        (SELECT COUNT(*) FROM citizens WHERE TIMESTAMPDIFF(YEAR, dob, CURDATE()) >= 18) AS eligibleCitizens,
        (SELECT COUNT(DISTINCT station_id) FROM citizens) AS assignedStations
    `);

    response.json({
      report: {
        ...counts,
        coverage: calculateCoverage(counts.eligibleCitizens, counts.registeredVoters),
      },
    });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
