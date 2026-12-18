
import { useState, useEffect } from "react";
import API from "./api";
import "./App.css";

function App() {
  const [properties, setProperties] = useState([]);
  const [rentalRequests, setRentalRequests] = useState([]);
  const [tenantRequests, setTenantRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [preferredLocation, setPreferredLocation] = useState("");
  const [maxMonthlyRent, setMaxMonthlyRent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [description, setDescription] = useState("");
  const [generating, setGenerating] = useState(false);

  const [formType, setFormType] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Tenant");

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [message, setMessage] = useState("");
  const [requestMessages, setRequestMessages] = useState({});
  const [dashboardMessage, setDashboardMessage] = useState("");
  const [tenantMessage, setTenantMessage] = useState("");

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState("");
  const [propertyMessage, setPropertyMessage] = useState("");

  async function fetchProperties() {
    try {
      const response = await API.get("/properties");
      setProperties(response.data);
      setError("");
    } catch (err) {
      setError("Unable to load properties. Please check the backend server.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchRentalRequests() {
    try {
      const token = localStorage.getItem("token");

      const response = await API.get("/requests/my-properties", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setRentalRequests(response.data);
      setDashboardMessage("");
    } catch (err) {
      setDashboardMessage(
        err.response?.data?.message || "Unable to load rental requests."
      );
    }
  }

  async function fetchTenantRequests() {
    try {
      const token = localStorage.getItem("token");

      const response = await API.get("/requests/my-requests", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setTenantRequests(response.data);
      setTenantMessage("");
    } catch (err) {
      setTenantMessage(
        err.response?.data?.message || "Unable to load your rental requests."
      );
    }
  }

  useEffect(() => {
    fetchProperties();
  }, []);

  useEffect(() => {
    if (user && user.role === "Landlord") {
      fetchRentalRequests();
      setTenantRequests([]);
    } else if (user && user.role === "Tenant") {
      fetchTenantRequests();
      setRentalRequests([]);
    } else {
      setRentalRequests([]);
      setTenantRequests([]);
    }
  }, [user]);

  const normalizeLocation = (location) =>
  location.toLowerCase().trim().replace(/[^a-z]/g, "");

const filteredProperties = properties.filter((property) => {
  const propertyLocation = normalizeLocation(property.location);
  const searchLocation = normalizeLocation(search);

  if (searchLocation === "trissur") {
    return propertyLocation.includes("thrissur");
  }

  return propertyLocation.includes(searchLocation);
});
  
  const recommendedProperties = properties.filter((property) => {
  if (!preferredLocation.trim() && !maxMonthlyRent) {
    return false;
  }

  const locationMatch =
    !preferredLocation.trim() ||
    property.location.toLowerCase().includes(
      preferredLocation.trim().toLowerCase()
    );

  const budgetMatch =
    !maxMonthlyRent ||
    Number(property.price) <= Number(maxMonthlyRent);

  return locationMatch && budgetMatch;
});

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    try {
      if (formType === "register") {
        await API.post("/auth/register", {
          name,
          email,
          password,
          role
        });

        setMessage("Registration successful! Please log in.");
        setFormType("login");
        setPassword("");
      } else {
        const response = await API.post("/auth/login", {
          email,
          password
        });

        const loggedInUser = response.data.user;
        const token = response.data.token;

        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(loggedInUser));

        setUser(loggedInUser);
        setMessage("Login successful!");
        setPassword("");
      }
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Something went wrong. Please try again."
      );
    }
  }

  async function handleRentalRequest(propertyId) {
    try {
      const token = localStorage.getItem("token");

      await API.post(
        "/requests",
        { propertyId },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setRequestMessages((previous) => ({
        ...previous,
        [propertyId]: "Rental request submitted successfully!"
      }));

      await fetchTenantRequests();
    } catch (err) {
      setRequestMessages((previous) => ({
        ...previous,
        [propertyId]:
          err.response?.data?.message || "Unable to submit rental request."
      }));
    }
  }

  async function handleAddProperty(e) {
    e.preventDefault();
    setPropertyMessage("");

    try {
      const token = localStorage.getItem("token");

      await API.post(
        "/properties",
        {
          title,
          location,
          price: Number(price),
          description
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setPropertyMessage("Property added successfully!");
      setTitle("");
      setLocation("");
      setPrice("");
      setDescription("");

      fetchProperties();
    } catch (err) {
      setPropertyMessage(
        err.response?.data?.message || "Unable to add property."
      );
    }
  }

  async function generateDescription() {
    if (!title || !location || !price) {
      setPropertyMessage(
        "Please enter property title, location and monthly rent first."
      );
      return;
    }

    try {
      setGenerating(true);
      setPropertyMessage("");

      const response = await API.post("/ai/generate-description", {
        keywords: `${title}, located in ${location}, monthly rent ₹${price}`
      });

      setDescription(response.data.description);
      setPropertyMessage("AI description generated successfully!");
    } catch (err) {
      setPropertyMessage(
        err.response?.data?.message ||
        "Unable to generate AI description. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleRequestStatus(requestId, status) {
    try {
      const token = localStorage.getItem("token");

      await API.put(
        `/requests/${requestId}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setDashboardMessage(
        `Rental request ${status.toLowerCase()} successfully!`
      );

      await fetchRentalRequests();
    } catch (err) {
      setDashboardMessage(
        err.response?.data?.message || "Unable to update request status."
      );
    }
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setRentalRequests([]);
    setTenantRequests([]);
    setRequestMessages({});
    setMessage("You have logged out.");
    setPropertyMessage("");
    setDashboardMessage("");
    setTenantMessage("");
  }

  return (
    <div className="app">
      <header className="navbar">
        <h2>StayEasy</h2>

        <nav>
          <a href="#home">Home</a>
          <a href="#properties">Properties</a>

          {user && user.role === "Landlord" && (
            <a href="#landlord">Landlord Dashboard</a>
          )}

          {user && user.role === "Tenant" && (
            <a href="#my-requests">My Rental Requests</a>
          )}

          <a href="#account">Account</a>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <h1>Find Your Perfect Apartment</h1>
          <p>Discover comfortable apartments that feel like home.</p>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search by location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button>Search</button>
          </div>
        </section>

        <section className="properties" id="properties">
          <h2>Available Properties</h2>

          {loading && <p>Loading properties...</p>}
          {error && <p>{error}</p>}

          {!loading && !error && filteredProperties.length === 0 && (
            <p>No properties found.</p>
          )}
          <div className="recommendation-section">
  <h2>AI Property Recommendations</h2>

  <input
    type="text"
    placeholder="Preferred location (e.g. Kochi)"
    value={preferredLocation}
    onChange={(e) => setPreferredLocation(e.target.value)}
  />

  <input
    type="number"
    placeholder="Maximum monthly rent (₹)"
    value={maxMonthlyRent}
    onChange={(e) => setMaxMonthlyRent(e.target.value)}
  />

  <h3>Recommended Properties</h3>

  {recommendedProperties.length === 0 ? (
    <p>No matching properties found.</p>
  ) : (
    recommendedProperties.map((property) => (
      <div key={property._id}>
      <p className="recommendation-badge">
      ⭐ Recommended for you
     </p>
        <h3>{property.title}</h3>
        <p>{property.location}</p>
        <p>Matches your preferred location and budget.</p>
        <p>₹{property.price} / month</p>
      </div>
    ))
  )}
</div>

          <div className="property-list">
            {filteredProperties.map((property) => (
              <div className="property-card" key={property._id}>
                <h3>{property.title}</h3>
                <p>Location: {property.location}</p>
                <h4>Price: ₹{property.price}</h4>
                <p>
                <strong>Description:</strong>{" "}
                 {property.description || "No description available."}
                </p>

                {user && user.role === "Tenant" && (
                  <>
                    <button
                      onClick={() => handleRentalRequest(property._id)}
                    >
                      Request Rental
                    </button>

                    {requestMessages[property._id] && (
                      <p>{requestMessages[property._id]}</p>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </section>

        {user && user.role === "Tenant" && (
          <section className="properties" id="my-requests">
            <h2>My Rental Requests</h2>

            <button onClick={fetchTenantRequests}>
              Refresh Request Status
            </button>

            {tenantMessage && <p>{tenantMessage}</p>}

            {tenantRequests.length === 0 && !tenantMessage && (
              <p>You have not submitted any rental requests yet.</p>
            )}

            <div className="property-list">
              {tenantRequests.map((request) => (
                <div className="property-card" key={request._id}>
                  <h3>{request.property?.title || "Property"}</h3>

                  <p>
                    Location: {request.property?.location || "Not available"}
                  </p>

                  <p>
                    Price: ₹{request.property?.price || "Not available"}
                  </p>

                  <p>
                    Request Status: <strong>{request.status || "Pending"}</strong>
                  </p>

                  {request.status === "Accepted" && (
                    <p>The landlord has accepted your rental request.</p>
                  )}

                  {request.status === "Rejected" && (
                    <p>The landlord has rejected your rental request.</p>
                  )}

                  {request.status === "Pending" && (
                    <p>Your request is waiting for the landlord's response.</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {user && user.role === "Landlord" && (
          <section className="account" id="landlord">
            <div>
              <h2>Landlord Dashboard</h2>
              <p>Add a new apartment to your property listings.</p>

              <form className="auth-form" onSubmit={handleAddProperty}>
                <input
                  type="text"
                  placeholder="Property Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />

                <input
                  type="text"
                  placeholder="Property Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />

                <input
                  type="number"
                  placeholder="Monthly Rent (₹)"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  min="1"
                  required
                />

                <textarea
                  placeholder="Property Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows="4"
                />

                <button
                  type="button"
                  onClick={generateDescription}
                  disabled={generating}
                >
                  {generating
                    ? "Generating..."
                    : "Generate Description with AI"}
                </button>

                <button type="submit">Add Property</button>
              </form>

              {propertyMessage && <p>{propertyMessage}</p>}
            </div>
          </section>
        )}

        {user && user.role === "Landlord" && (
          <section className="properties" id="requests">
            <h2>Rental Requests</h2>

            {dashboardMessage && <p>{dashboardMessage}</p>}

            {rentalRequests.length === 0 && !dashboardMessage && (
              <p>No rental requests received yet.</p>
            )}

            <div className="property-list">
              {rentalRequests.map((request) => (
                <div className="property-card" key={request._id}>
                  <h3>{request.property?.title || "Property"}</h3>

                  <p>
                    Location: {request.property?.location || "Not available"}
                  </p>

                  <p>
                    Tenant: {request.tenant?.name || "Not available"}
                  </p>

                  <p>
                    Email: {request.tenant?.email || "Not available"}
                  </p>

                  <p>Status: {request.status || "Pending"}</p>

                  {request.status === "Pending" && (
                    <>
                      <button
                        onClick={() =>
                          handleRequestStatus(request._id, "Accepted")
                        }
                      >
                        Accept
                      </button>

                      <button
                        onClick={() =>
                          handleRequestStatus(request._id, "Rejected")
                        }
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="account" id="account">
          {user ? (
            <div>
              <h2>Welcome, {user.name}!</h2>
              <p>You are logged in as: {user.role}</p>
              <button onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <div>
              <h2>
                {formType === "login" ? "Login" : "Create an Account"}
              </h2>

              <div className="auth-switch">
                <button
                  onClick={() => {
                    setFormType("login");
                    setMessage("");
                  }}
                >
                  Login
                </button>

                <button
                  onClick={() => {
                    setFormType("register");
                    setMessage("");
                  }}
                >
                  Register
                </button>
              </div>

              <form className="auth-form" onSubmit={handleSubmit}>
                {formType === "register" && (
                  <>
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />

                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    >
                      <option value="Tenant">Tenant</option>
                      <option value="Landlord">Landlord</option>
                    </select>
                  </>
                )}

                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button type="submit">
                  {formType === "login" ? "Login" : "Register"}
                </button>
              </form>

              {message && <p>{message}</p>}
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>StayEasy - Apartment Rental Platform</p>
      </footer>
    </div>
  );
}

export default App;
