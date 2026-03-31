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

const navGroups = [
  {
    title: "Overview",
    items: [{ id: "dashboard", label: "Dashboard", icon: "DB" }],
  },
  {
    title: "Citizens & Voters",
    items: [
      { id: "citizens", label: "Citizens", icon: "CT" },
      { id: "register", label: "Register Citizen", icon: "RG" },
      { id: "voters", label: "Voter Registration", icon: "VR" },
    ],
  },
  {
    title: "Management",
    items: [
      { id: "constituencies", label: "Constituencies", icon: "CN" },
      { id: "stations", label: "Polling Stations", icon: "PS" },
      { id: "officers", label: "Officers", icon: "OF" },
      { id: "elections", label: "Elections", icon: "EL" },
    ],
  },
  {
    title: "Voting & Reports",
    items: [
      { id: "cast-vote", label: "Cast Vote", icon: "CV" },
      { id: "view-voters", label: "View Voters", icon: "VW" },
      { id: "reports", label: "Reports", icon: "RP" },
    ],
  },
];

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
  const [activeView, setActiveView] = useState("citizens");
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState("Loading records...");
  const [loading, setLoading] = useState(true);

  const selectedCitizen = useMemo(
    () => citizens.find((citizen) => citizen.citizen_id === selectedId) || null,
    [citizens, selectedId]
  );

  const filteredStations = useMemo(() => {
    if (!form.constituency_id) {
      return [];
    }
    return stations.filter(
      (station) => String(station.constituency_id) === String(form.constituency_id)
    );
  }, [stations, form.constituency_id]);

  const registeredCitizens = useMemo(
    () => citizens.filter((citizen) => citizen.voter_id),
    [citizens]
  );

  const adultsWithoutRegistration = useMemo(
    () => citizens.filter((citizen) => citizen.age >= 18 && !citizen.voter_id),
    [citizens]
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
        setSelectedId(null);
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

    if (citizenRes.records.length === 0) {
      setSelectedId(null);
      return;
    }

    const hasCurrentSelection = citizenRes.records.some(
      (citizen) => citizen.citizen_id === selectedId
    );

    setSelectedId(hasCurrentSelection ? selectedId : citizenRes.records[0].citizen_id);
  }

  async function refreshSummary() {
    const summaryRes = await request("/reports/summary");
    setSummary(summaryRes.report);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => {
      if (name === "constituency_id") {
        return {
          ...current,
          constituency_id: value,
          station_id: "",
        };
      }

      return {
        ...current,
        [name]: value,
      };
    });
  }

  async function handleSearch(event) {
    event.preventDefault();
    try {
      await loadCitizens(searchTerm);
      setStatus(searchTerm ? `Search completed for "${searchTerm}".` : "Showing all records.");
      setActiveView("citizens");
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
      setSearchTerm("");
      await loadCitizens("");
      await refreshSummary();
      setStatus("Citizen inserted successfully.");
      setActiveView("citizens");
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
      await loadCitizens(searchTerm);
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
      await loadCitizens(searchTerm);
      await refreshSummary();
      setStatus("Citizen deleted successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  function handleRowSelect(citizen) {
    setSelectedId(citizen.citizen_id);
    setActiveView("register");
    setStatus(`Selected citizen ${citizen.first_name} ${citizen.last_name}.`);
  }

  function resetFormForNewCitizen() {
    setSelectedId(null);
    setForm(emptyForm);
    setActiveView("register");
    setStatus("Ready to register a new citizen.");
  }

  function getHeaderCopy() {
    const copy = {
      dashboard: {
        title: "Dashboard",
        text: "Overview of election records, eligible voters, and registration coverage.",
      },
      citizens: {
        title: "Citizens",
        text: "Browse, search, and navigate all citizen records from one table.",
      },
      register: {
        title: "Register Citizen",
        text: "Insert a new citizen or edit the currently selected record safely.",
      },
      voters: {
        title: "Voter Registration",
        text: "See citizens with voter registrations and identify pending adult records.",
      },
      constituencies: {
        title: "Constituencies",
        text: "Review available constituencies and their assigned citizen counts.",
      },
      stations: {
        title: "Polling Stations",
        text: "View polling stations and the constituency mapping used by the form.",
      },
      officers: {
        title: "Officers",
        text: "Management view reserved for officer data integration.",
      },
      elections: {
        title: "Elections",
        text: "Election schedule and type management section.",
      },
      "cast-vote": {
        title: "Cast Vote",
        text: "Voting workflow placeholder connected to voter master data.",
      },
      "view-voters": {
        title: "View Voters",
        text: "Quick list of all registered voters with eligibility context.",
      },
      reports: {
        title: "Reports",
        text: "Processing output and analytical summaries for the assignment.",
      },
    };

    return copy[activeView];
  }

  function renderDashboard() {
    return (
      <>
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

        <section className="content-grid two-up">
          <article className="panel">
            <div className="panel-header compact">
              <div>
                <h2>Coverage Snapshot</h2>
                <p>Assignment processing logic based on age and registration.</p>
              </div>
            </div>
            <div className="detail-list">
              <p><strong>Coverage:</strong> {summary?.coverage ?? "0%"}</p>
              <p><strong>Unregistered adults:</strong> {adultsWithoutRegistration.length}</p>
              <p><strong>Constituencies:</strong> {constituencies.length}</p>
              <p><strong>Stations:</strong> {stations.length}</p>
            </div>
          </article>

          <article className="panel">
            <div className="panel-header compact">
              <div>
                <h2>Selected Citizen</h2>
                <p>Live selection from the citizens table.</p>
              </div>
            </div>
            {selectedCitizen ? (
              <div className="detail-list">
                <p><strong>Name:</strong> {selectedCitizen.first_name} {selectedCitizen.last_name}</p>
                <p><strong>Age:</strong> {selectedCitizen.age} years</p>
                <p><strong>Constituency:</strong> {selectedCitizen.constituency_name}</p>
                <p><strong>Status:</strong> {selectedCitizen.voter_id ? "Registered voter" : "Citizen only"}</p>
              </div>
            ) : (
              <p className="muted">No citizen selected.</p>
            )}
          </article>
        </section>
      </>
    );
  }

  function renderCitizensTable() {
    return (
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
          <button type="button" className="secondary" onClick={resetFormForNewCitizen}>
            Register New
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
                <th>Voter</th>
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
                  <td>{citizen.voter_id ? "Yes" : "No"}</td>
                </tr>
              ))}
              {!loading && citizens.length === 0 && (
                <tr>
                  <td colSpan="7" className="empty-state">
                    No matching records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  function renderRegisterForm() {
    return (
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>{selectedId ? "Update Citizen" : "Register Citizen"}</h2>
            <p>
              The polling station dropdown is filtered by constituency and stays disabled
              until a constituency is chosen.
            </p>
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
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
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
              disabled={!form.constituency_id || filteredStations.length === 0}
            >
              <option value="">
                {!form.constituency_id
                  ? "Select constituency first"
                  : filteredStations.length === 0
                    ? "No stations available"
                    : "Select polling station"}
              </option>
              {filteredStations.map((station) => (
                <option key={station.station_id} value={station.station_id}>
                  {station.name} - {station.location}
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
            <button type="button" className="ghost" onClick={resetFormForNewCitizen}>
              Clear Form
            </button>
          </div>
        </form>
      </section>
    );
  }

  function renderSimpleTable(title, rows, columns, emptyMessage) {
    return (
      <section className="panel">
        <div className="panel-header compact">
          <div>
            <h2>{title}</h2>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id ?? row.citizen_id ?? row.station_id ?? row.constituency_id ?? index}>
                  {columns.map((column) => (
                    <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="empty-state">
                    {emptyMessage}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  function renderPlaceholder(title, message) {
    return (
      <section className="panel">
        <div className="placeholder-card">
          <h2>{title}</h2>
          <p>{message}</p>
          <p className="muted">
            This screen is active in the dashboard and ready for future table/API expansion
            without breaking the navigation layout.
          </p>
        </div>
      </section>
    );
  }

  function renderActiveView() {
    switch (activeView) {
      case "dashboard":
        return renderDashboard();
      case "citizens":
        return renderCitizensTable();
      case "register":
        return renderRegisterForm();
      case "voters":
        return renderSimpleTable(
          "Registered Voters",
          registeredCitizens,
          [
            { key: "citizen_id", label: "Citizen ID" },
            { key: "voter_id", label: "Voter ID" },
            {
              key: "name",
              label: "Name",
              render: (row) => `${row.first_name} ${row.last_name}`,
            },
            { key: "constituency_name", label: "Constituency" },
            { key: "station_name", label: "Station" },
          ],
          "No voter registrations found."
        );
      case "constituencies":
        return renderSimpleTable(
          "Constituencies",
          constituencies,
          [
            { key: "constituency_id", label: "ID" },
            { key: "name", label: "Name" },
            { key: "state", label: "State" },
            {
              key: "citizens",
              label: "Citizens",
              render: (row) =>
                citizens.filter(
                  (citizen) =>
                    String(citizen.constituency_id) === String(row.constituency_id)
                ).length,
            },
          ],
          "No constituencies found."
        );
      case "stations":
        return renderSimpleTable(
          "Polling Stations",
          stations,
          [
            { key: "station_id", label: "ID" },
            { key: "name", label: "Station" },
            { key: "location", label: "Location" },
            {
              key: "constituency",
              label: "Constituency ID",
              render: (row) => row.constituency_id,
            },
          ],
          "No polling stations found."
        );
      case "officers":
        return renderPlaceholder(
          "Officers",
          "Officer management UI is prepared in the dashboard layout, but the current backend schema does not yet expose officer data."
        );
      case "elections":
        return renderPlaceholder(
          "Elections",
          "Election scheduling can be added next by extending the existing MySQL schema and Express routes."
        );
      case "cast-vote":
        return renderPlaceholder(
          "Cast Vote",
          "Voting flow is intentionally isolated until vote tables and validation rules are added, so the menu stays functional without UI errors."
        );
      case "view-voters":
        return renderSimpleTable(
          "View Voters",
          registeredCitizens,
          [
            { key: "voter_id", label: "Voter ID" },
            {
              key: "name",
              label: "Citizen",
              render: (row) => `${row.first_name} ${row.last_name}`,
            },
            { key: "phone", label: "Phone" },
            {
              key: "eligibility",
              label: "Eligibility",
              render: (row) => (row.age >= 18 ? "Eligible" : "Not Eligible"),
            },
          ],
          "No registered voters available."
        );
      case "reports":
        return (
          <section className="content-grid two-up">
            <article className="panel">
              <div className="panel-header compact">
                <div>
                  <h2>Eligibility Processing Report</h2>
                  <p>Backend logic computes age-based eligibility and registration status.</p>
                </div>
              </div>
              <div className="detail-list">
                <p><strong>Adults in system:</strong> {summary?.eligibleCitizens ?? 0}</p>
                <p><strong>Registered voters:</strong> {summary?.registeredVoters ?? 0}</p>
                <p><strong>Unregistered adults:</strong> {adultsWithoutRegistration.length}</p>
                <p><strong>Coverage:</strong> {summary?.coverage ?? "0%"}</p>
              </div>
            </article>

            <article className="panel">
              <div className="panel-header compact">
                <div>
                  <h2>Pending Adult Citizens</h2>
                  <p>Citizens eligible by age but not yet in voter registrations.</p>
                </div>
              </div>
              <div className="mini-list">
                {adultsWithoutRegistration.length > 0 ? (
                  adultsWithoutRegistration.map((citizen) => (
                    <div key={citizen.citizen_id} className="mini-list-item">
                      <span>{citizen.first_name} {citizen.last_name}</span>
                      <small>{citizen.constituency_name}</small>
                    </div>
                  ))
                ) : (
                  <p className="muted">No pending adult citizens.</p>
                )}
              </div>
            </article>
          </section>
        );
      default:
        return renderDashboard();
    }
  }

  const header = getHeaderCopy();

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <p className="brand-kicker">Election Management</p>
          <h1>Admin Panel</h1>
        </div>

        {navGroups.map((group) => (
          <div key={group.title} className="nav-group">
            <p className="nav-title">{group.title}</p>
            <div className="nav-links">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link ${activeView === item.id ? "active" : ""}`}
                  onClick={() => setActiveView(item.id)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow">Database System Assignment</p>
            <h2>{header.title}</h2>
            <p className="subtitle">{header.text}</p>
          </div>
          <div className="status-card">
            <span className="status-label">System Message</span>
            <p>{status}</p>
          </div>
        </header>

        {renderActiveView()}
      </main>
    </div>
  );
}

export default App;
