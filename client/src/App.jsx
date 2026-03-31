import { useEffect, useMemo, useState } from "react";

const emptyForm = {
  citizen_id: "",
  first_name: "",
  last_name: "",
  dob: "",
  gender: "Male",
  aadhaar_no: "",
  phone: "",
  email: "",
  constituency_id: "",
  station_id: "",
};

const apiBase = "http://localhost:5000/api";

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

function App() {
  const [citizens, setCitizens] = useState([]);
  const [constituencies, setConstituencies] = useState([]);
  const [stations, setStations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState("Loading records...");
  const [loading, setLoading] = useState(true);

  const selectedCitizen = useMemo(
    () => citizens.find((citizen) => citizen.citizen_id === selectedId) || null,
    [citizens, selectedId]
  );

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedCitizen) {
      setForm({
        citizen_id: selectedCitizen.citizen_id,
        first_name: selectedCitizen.first_name,
        last_name: selectedCitizen.last_name,
        dob: selectedCitizen.dob,
        gender: selectedCitizen.gender,
        aadhaar_no: selectedCitizen.aadhaar_no,
        phone: selectedCitizen.phone,
        email: selectedCitizen.email,
        constituency_id: String(selectedCitizen.constituency_id),
        station_id: String(selectedCitizen.station_id),
      });
    } else {
      setForm(emptyForm);
    }
  }, [selectedCitizen]);

  async function loadInitialData() {
    try {
      setLoading(true);
      const [citizenRes, constituencyRes, stationRes, summaryRes] = await Promise.all([
        request("/citizens"),
        request("/constituencies"),
        request("/stations"),
        request("/reports/summary"),
      ]);

      setCitizens(citizenRes.records);
      setConstituencies(constituencyRes.records);
      setStations(stationRes.records);
      setSummary(summaryRes.report);

      if (citizenRes.records.length > 0) {
        setSelectedId(citizenRes.records[0].citizen_id);
        setStatus("Records loaded successfully.");
      } else {
        setStatus("No records found. Add your first citizen.");
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadCitizens(term = searchTerm) {
    const query = term ? `?search=${encodeURIComponent(term)}` : "";
    const citizenRes = await request(`/citizens${query}`);
    setCitizens(citizenRes.records);
    if (citizenRes.records.length > 0) {
      setSelectedId(citizenRes.records[0].citizen_id);
    } else {
      setSelectedId(null);
    }
  }

  async function refreshSummary() {
    const summaryRes = await request("/reports/summary");
    setSummary(summaryRes.report);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "constituency_id" ? { station_id: "" } : {}),
    }));
  }

  async function handleSearch(event) {
    event.preventDefault();
    try {
      await loadCitizens(searchTerm);
      setStatus(searchTerm ? `Search completed for "${searchTerm}".` : "Showing all records.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleFirst() {
    try {
      const response = await request("/citizens/first");
      setSelectedId(response.record.citizen_id);
      setStatus("Moved to first record.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleLast() {
    try {
      const response = await request("/citizens/last");
      setSelectedId(response.record.citizen_id);
      setStatus("Moved to last record.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleInsert(event) {
    event.preventDefault();
    try {
      await request("/citizens", {
        method: "POST",
        body: JSON.stringify(form),
      });
      await loadCitizens();
      await refreshSummary();
      setStatus("Citizen inserted successfully.");
      setForm(emptyForm);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleUpdate() {
    if (!selectedId) {
      setStatus("Select a record before updating.");
      return;
    }

    try {
      await request(`/citizens/${selectedId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      await loadCitizens();
      await refreshSummary();
      setSelectedId(Number(selectedId));
      setStatus("Citizen updated successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleDelete() {
    if (!selectedId) {
      setStatus("Select a record before deleting.");
      return;
    }

    try {
      await request(`/citizens/${selectedId}`, {
        method: "DELETE",
      });
      await loadCitizens();
      await refreshSummary();
      setStatus("Citizen deleted successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  function handleRowSelect(citizen) {
    setSelectedId(citizen.citizen_id);
    setStatus(`Selected citizen ${citizen.first_name} ${citizen.last_name}.`);
  }

  const filteredStations = useMemo(() => {
    if (!form.constituency_id) {
      return stations;
    }
    return stations.filter(
      (station) => String(station.constituency_id) === String(form.constituency_id)
    );
  }, [stations, form.constituency_id]);

  return (
    <div className="app-shell">
      <header className="hero-banner">
        <div>
          <p className="eyebrow">Database System Assignment</p>
          <h1>Election Management System</h1>
          <p className="subtitle">
            React + MySQL application for voter record administration, navigation,
            search, CRUD operations, and eligibility analytics.
          </p>
        </div>
        <div className="status-card">
          <span className="status-label">System Message</span>
          <p>{status}</p>
        </div>
      </header>

      <section className="metrics-grid">
        <article className="metric-card">
          <span>Total Citizens</span>
          <strong>{summary?.totalCitizens ?? 0}</strong>
        </article>
        <article className="metric-card">
          <span>Registered Voters</span>
          <strong>{summary?.registeredVoters ?? 0}</strong>
        </article>
        <article className="metric-card">
          <span>Eligible Citizens</span>
          <strong>{summary?.eligibleCitizens ?? 0}</strong>
        </article>
        <article className="metric-card">
          <span>Assigned Stations</span>
          <strong>{summary?.assignedStations ?? 0}</strong>
        </article>
      </section>

      <main className="main-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Citizen Records</h2>
              <p>View all records, search by name or Aadhaar, and navigate directly.</p>
            </div>
            <form className="search-bar" onSubmit={handleSearch}>
              <input
                type="text"
                placeholder="Search by name, phone, or Aadhaar"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <button type="submit">Search</button>
            </form>
          </div>

          <div className="action-row">
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                loadInitialData();
              }}
            >
              View All
            </button>
            <button type="button" onClick={handleFirst}>
              First Record
            </button>
            <button type="button" onClick={handleLast}>
              Last Record
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>DOB</th>
                  <th>Phone</th>
                  <th>Constituency</th>
                  <th>Station</th>
                </tr>
              </thead>
              <tbody>
                {citizens.map((citizen) => (
                  <tr
                    key={citizen.citizen_id}
                    className={selectedId === citizen.citizen_id ? "selected-row" : ""}
                    onClick={() => handleRowSelect(citizen)}
                  >
                    <td>{citizen.citizen_id}</td>
                    <td>{citizen.first_name} {citizen.last_name}</td>
                    <td>{citizen.dob}</td>
                    <td>{citizen.phone}</td>
                    <td>{citizen.constituency_name}</td>
                    <td>{citizen.station_name}</td>
                  </tr>
                ))}
                {!loading && citizens.length === 0 && (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      No matching records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Citizen Form</h2>
              <p>Insert new records or update/delete the selected record.</p>
            </div>
          </div>

          <form className="form-grid" onSubmit={handleInsert}>
            <label>
              Citizen ID
              <input
                name="citizen_id"
                type="number"
                value={form.citizen_id}
                onChange={handleChange}
                placeholder="Auto or manual"
              />
            </label>
            <label>
              First Name
              <input name="first_name" value={form.first_name} onChange={handleChange} required />
            </label>
            <label>
              Last Name
              <input name="last_name" value={form.last_name} onChange={handleChange} required />
            </label>
            <label>
              Date of Birth
              <input name="dob" type="date" value={form.dob} onChange={handleChange} required />
            </label>
            <label>
              Gender
              <select name="gender" value={form.gender} onChange={handleChange}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Aadhaar Number
              <input name="aadhaar_no" value={form.aadhaar_no} onChange={handleChange} required />
            </label>
            <label>
              Phone
              <input name="phone" value={form.phone} onChange={handleChange} required />
            </label>
            <label>
              Email
              <input name="email" type="email" value={form.email} onChange={handleChange} />
            </label>
            <label>
              Constituency
              <select
                name="constituency_id"
                value={form.constituency_id}
                onChange={handleChange}
                required
              >
                <option value="">Select constituency</option>
                {constituencies.map((constituency) => (
                  <option key={constituency.constituency_id} value={constituency.constituency_id}>
                    {constituency.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Polling Station
              <select
                name="station_id"
                value={form.station_id}
                onChange={handleChange}
                required
              >
                <option value="">Select polling station</option>
                {filteredStations.map((station) => (
                  <option key={station.station_id} value={station.station_id}>
                    {station.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-actions">
              <button type="submit">Insert</button>
              <button type="button" className="secondary" onClick={handleUpdate}>
                Update
              </button>
              <button type="button" className="danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </form>
        </section>

        <section className="panel full-width">
          <div className="panel-header">
            <div>
              <h2>Eligibility Processing Report</h2>
              <p>
                Assignment processing logic: the backend computes voter eligibility
                based on age and registration linkage.
              </p>
            </div>
          </div>

          <div className="report-layout">
            <div className="report-card">
              <h3>Current Selection</h3>
              {selectedCitizen ? (
                <>
                  <p><strong>Name:</strong> {selectedCitizen.first_name} {selectedCitizen.last_name}</p>
                  <p><strong>Age:</strong> {selectedCitizen.age} years</p>
                  <p><strong>Eligibility:</strong> {selectedCitizen.age >= 18 ? "Eligible" : "Not Eligible"}</p>
                  <p><strong>Voter Status:</strong> {selectedCitizen.voter_id ? "Registered" : "Pending"}</p>
                </>
              ) : (
                <p>No citizen selected.</p>
              )}
            </div>

            <div className="report-card">
              <h3>Backend Processing Output</h3>
              <p><strong>Adults in system:</strong> {summary?.eligibleCitizens ?? 0}</p>
              <p><strong>Registered voters:</strong> {summary?.registeredVoters ?? 0}</p>
              <p><strong>Unregistered adults:</strong> {(summary?.eligibleCitizens ?? 0) - (summary?.registeredVoters ?? 0)}</p>
              <p><strong>Coverage:</strong> {summary?.coverage ?? "0%"}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
