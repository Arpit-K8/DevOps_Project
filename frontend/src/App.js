import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";
import FlowImage from "./FlowImage.png";

const deliverySteps = [
  "Developer Code Push (GitHub)",
  "GitHub Actions Trigger",
  "Build Stage (Install deps + compile/test)",
  "Docker Build (Create service images)",
  "Push to Docker Hub",
  "Docker Compose Deployment",
  "Frontend + Backend + Database Containers",
  "Application Running",
];

const actionFlows = {
  idle: {
    label: "Ready",
    title: "Live Action Tracker",
    description: "Select any action and the tracker above will animate the exact data journey.",
    status: "Ready for add, search, clear, or delete.",
    phases: [
      "Idle",
      "Awaiting action",
      "Backend connect",
      "Response wait",
      "Frontend refresh",
    ],
    line: "Idle -> Awaiting action -> Backend -> Response -> Frontend refresh",
    accent: "idle",
  },
  add: {
    label: "Add Item",
    title: "Create Flow Tracker",
    description: "A new item is created, stored in MongoDB, and then refreshed back into the UI.",
    status: "Adding item with live transfer animation...",
    phases: [
      "Data send",
      "Backend receive",
      "MongoDB store",
      "Response return",
      "Frontend refresh",
    ],
    line: "Data send -> Backend -> MongoDB -> Response -> Frontend refresh",
    accent: "add",
  },
  search: {
    label: "Search",
    title: "Search Flow Tracker",
    description: "The query moves through backend filtering and returns matched records only.",
    status: "Searching with live backend filtering...",
    phases: [
      "Query send",
      "Backend lookup",
      "MongoDB filter",
      "Response return",
      "Frontend refresh",
    ],
    line: "Query send -> Backend -> MongoDB filter -> Response -> Frontend refresh",
    accent: "search",
  },
  clear: {
    label: "Clear",
    title: "Clear Filter Tracker",
    description: "The filter is removed and the full list is restored from the backend.",
    status: "Clearing search and restoring the full list...",
    phases: [
      "Clear filter",
      "Backend request",
      "MongoDB list",
      "Response return",
      "Frontend refresh",
    ],
    line: "Clear filter -> Backend -> MongoDB list -> Response -> Frontend refresh",
    accent: "clear",
  },
  remove: {
    label: "Delete",
    title: "Delete Flow Tracker",
    description: "The selected item is removed in the backend and the UI refreshes afterward.",
    status: "Deleting item with live backend sync...",
    phases: [
      "Delete send",
      "Backend receive",
      "MongoDB remove",
      "Response return",
      "Frontend refresh",
    ],
    line: "Delete send -> Backend -> MongoDB remove -> Response -> Frontend refresh",
    accent: "delete",
  },
};

function App() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState(0);
  const [flowStepIndex, setFlowStepIndex] = useState(-1);
  const [activeAction, setActiveAction] = useState("idle");
  const [simulationStepIndex, setSimulationStepIndex] = useState(-1);
  const activeActionMeta = actionFlows[activeAction] || actionFlows.idle;

  const playSimulation = async (actionKey, runFn) => {
    const meta = actionFlows[actionKey] || actionFlows.idle;
    const stepSequence = meta.phases;
    setActiveAction(actionKey);
    setIsSimulating(true);
    setSimulationProgress(0);
    setSimulationStepIndex(0);
    setStatus(meta.status);

    const progressTimer = window.setInterval(() => {
      setSimulationProgress((current) => Math.min(current + 2, 100));
    }, 60);

    const stepTimers = stepSequence.map((_, index) =>
      window.setTimeout(() => setSimulationStepIndex(index), index * 600),
    );

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 3000));
      if (runFn) {
        await runFn();
      }
    } finally {
      window.clearInterval(progressTimer);
      stepTimers.forEach((timer) => window.clearTimeout(timer));
      setSimulationProgress(100);
      window.setTimeout(() => {
        setIsSimulating(false);
        setSimulationStepIndex(-1);
        setSimulationProgress(0);
      }, 500);
    }
  };

  const fetchItems = async (query = activeSearch) => {
    try {
      setIsLoading(true);
      setFlowStepIndex(query ? 4 : 4);
      setStatus(query ? `Searching backend for \"${query}\"...` : "Loading items from backend...");
      const res = await axios.get("http://localhost:5000/api/items", {
        params: query ? { q: query } : {},
      });
      setItems(res.data);
      setFlowStepIndex(5);
      setStatus(query ? `Search results loaded for \"${query}\"` : "Items loaded from backend");
    } catch (err) {
      setStatus(activeSearch ? "Failed to search items from backend" : "Failed to load items from backend");
    } finally {
      setIsLoading(false);
    }
  };

  const addItem = async () => {
    if (!name.trim()) return;
    try {
      setIsLoading(true);
      setFlowStepIndex(0);
      setStatus("Preparing create flow...");

      setFlowStepIndex(1);
      await axios.post("http://localhost:5000/api/items", { name });

      setFlowStepIndex(2);
      setName("");

      await playSimulation("add", async () => {
        setFlowStepIndex(3);
        await fetchItems(activeSearch);
      });
      setStatus("Data sent -> stored -> response returned -> UI synced");
    } catch (err) {
      setStatus("Failed to save item to backend");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async () => {
    const query = searchInput.trim();
    setActiveSearch(query);
    setIsLoading(true);
    try {
      await playSimulation("search", async () => {
        await fetchItems(query);
      });
      setStatus(query ? `Search results loaded for \"${query}\"` : "Search results loaded");
    } catch (err) {
      setStatus("Failed to search items from backend");
    } finally {
      setIsLoading(false);
    }
  };

  const clearSearch = async () => {
    setIsLoading(true);
    try {
      await playSimulation("clear", async () => {
        setSearchInput("");
        setActiveSearch("");
        await fetchItems("");
      });
      setStatus("Search cleared and full list restored");
    } catch (err) {
      setStatus("Failed to clear search");
    } finally {
      setIsLoading(false);
    }
  };

  const deleteItem = async (id) => {
    try {
      setIsLoading(true);
        await playSimulation("remove", async () => {
          setStatus("Deleting item from backend...");
          await axios.delete(`http://localhost:5000/api/items/${id}`);
          await fetchItems(activeSearch);
      });
      setStatus("Item deleted and list refreshed");
    } catch (err) {
      setStatus("Failed to delete item");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  return (
    <div className="page-shell">
      <div className="bg-orb bg-orb-a" />
      <div className="bg-orb bg-orb-b" />

      <nav className="top-navbar">
        <a href="#" className="nav-logo" style={{ textDecoration: 'none' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
          <span className="nav-title">DevOps Project</span>
        </a>
        <ul className="nav-links">
          <li><a href="#architecture">Architecture</a></li>
          <li><a href="#workflow">Workflow</a></li>
          <li><a href="#console">Live Console</a></li>
        </ul>
        <div className="nav-user">
          <div className="avatar">A</div>
          <span>Arpit</span>
        </div>
      </nav>

      <main className="app-wrap">
        <section className="hero card" id="architecture">
          <p className="eyebrow">Assessment Showcase</p>
          <h1>Development of Multi-Container Microservices Application</h1>
          <p className="subtitle">
            Docker Compose setup with React frontend, Node.js backend API, and MongoDB database,
            including CI/CD delivery flow and runtime data synchronization.
          </p>

          <div className="service-grid">
            <article className="service-card">
              <h3>Frontend</h3>
              <p>React app collects input and visualizes synced records.</p>
            </article>
            <article className="service-card">
              <h3>Backend</h3>
              <p>Node.js API validates requests and manages persistence logic.</p>
            </article>
            <article className="service-card">
              <h3>Database</h3>
              <p>MongoDB stores and serves item documents for the API layer.</p>
            </article>
          </div>
        </section>

        <section className="card" id="workflow">
          <h2>CI/CD and Deployment Workflow</h2>
          <img 
            src={FlowImage} 
            alt="CI/CD Flow Diagram" 
            className="flow-image" 
          />
        </section>

        <section className={`card tracker-card action-${activeActionMeta.accent}`} id="console">
          <div className="tracker-head">
            <div>
              <p className="eyebrow">{activeActionMeta.label} Flow</p>
              <h2>Live Data Console</h2>
            </div>
            <span className="tracker-badge">{isSimulating ? "Live Sync" : "Idle"}</span>
          </div>
          <p className="hint" style={{ marginBottom: '24px' }}>
            {activeActionMeta.description} Use the inputs below to trigger actions and watch the data journey in real-time.
          </p>

          <div className="transfer-node" style={{ marginBottom: '32px' }}>
            <div className="transfer-track" aria-hidden="true">
              <div
                className={`transfer-fill action-${activeActionMeta.accent}`}
                style={{
                  width: isSimulating
                    ? `${simulationProgress}%`
                    : flowStepIndex < 0
                      ? "0%"
                      : `${((flowStepIndex + 1) / 5) * 100}%`,
                  opacity: isSimulating ? 1 : 0.8,
                }}
              />
              <div
                className={`transfer-glow action-${activeActionMeta.accent}`}
                style={{ left: `calc(${simulationProgress}% - 8px)`, opacity: isSimulating ? 1 : 0 }}
              />
            </div>
            
            <ol className="step-list compact" style={{ marginTop: '20px' }}>
              {activeActionMeta.phases.map((step, index) => {
                const state = isSimulating
                  ? simulationStepIndex >= index
                    ? "done"
                    : index === simulationStepIndex + 1
                      ? "active"
                      : "todo"
                  : flowStepIndex >= index
                    ? "done"
                    : "todo";

                return (
                  <li key={step} className={`step-item ${state}`}>
                    <span className="step-index">{index + 1}</span>
                    <span className="step-text">{step}</span>
                  </li>
                );
              })}
            </ol>
            <p className={`status ${status.includes("Failed") ? "error" : "ok"}`}>{status || activeActionMeta.status}</p>
          </div>

          <div className="search-row">
            <input
              className="item-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search item name"
            />
            <button className="search-btn" onClick={handleSearch} disabled={isLoading}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              Search
            </button>
            <button className="clear-btn" onClick={clearSearch} disabled={isLoading}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              Clear
            </button>
          </div>

          <div className="form-row">
            <input
              className="item-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter item name"
            />
            <button className="add-btn" onClick={addItem} disabled={isLoading}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              {isLoading ? "Processing..." : "Add Item"}
            </button>
          </div>

          <ul className="item-list">
            {items.map((i) => (
              <li key={i._id} className="item-row">
                <span>{i.name}</span>
                <button className="delete-btn" onClick={() => deleteItem(i._id)} disabled={isLoading}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '6px'}}><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default App;
