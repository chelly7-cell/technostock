"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  LayoutDashboard,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

type Material = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  min_quantity: number;
  description: string | null;
};

type Movement = {
  id: string;
  material_name: string;
  movement_type: string;
  quantity: number;
  note: string | null;
  created_at: string;
};

type Props = {
  initialMaterials: Material[];
  initialMovements: Movement[];
};

const categories = [
  "Sensors",
  "Microcontrollers",
  "Motors & Drivers",
  "Electronic Components",
  "Tools",
  "Other",
];

const emptyForm = {
  name: "",
  category: "Sensors",
  quantity: "0",
  unit: "pcs",
  min_quantity: "2",
  description: "",
};

async function sendRequest(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Something went wrong.");
  }

  return result;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function InventoryDashboard({
  initialMaterials,
  initialMovements,
}: Props) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [movements, setMovements] = useState(initialMovements);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [activePage, setActivePage] = useState("Overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const totalTypes = materials.length;
  const totalQuantity = materials.reduce((sum, item) => sum + item.quantity, 0);
  const lowStock = materials.filter(
    (item) => item.quantity <= item.min_quantity
  ).length;
  const categoryCount = new Set(materials.map((item) => item.category)).size;

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All categories" ||
        item.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [materials, search, categoryFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setMessage("");
    setModalOpen(true);
  }

  function openEdit(item: Material) {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      min_quantity: String(item.min_quantity),
      description: item.description ?? "",
    });
    setMessage("");
    setModalOpen(true);
  }

  async function refreshData() {
    const [materialsResponse, movementsResponse] = await Promise.all([
      fetch("/api/materials-data"),
      fetch("/api/movements"),
    ]);

    if (materialsResponse.ok) {
      const data = await materialsResponse.json();
      setMaterials(data.materials ?? []);
    }

    if (movementsResponse.ok) {
      const data = await movementsResponse.json();
      setMovements(data.movements ?? []);
    }
  }

  async function saveMaterial(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const body = {
        name: form.name,
        category: form.category,
        quantity: Number(form.quantity),
        unit: form.unit,
        min_quantity: Number(form.min_quantity),
        description: form.description,
      };

      if (editing) {
        await sendRequest(`/api/materials/${editing.id}`, "PATCH", body);
      } else {
        await sendRequest("/api/materials", "POST", body);
      }

      setModalOpen(false);
      window.location.reload();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save material."
      );
    } finally {
      setLoading(false);
    }
  }

  async function changeStock(item: Material, type: "IN" | "OUT") {
    const raw = window.prompt(
      `${type === "IN" ? "Add stock to" : "Remove stock from"} ${item.name}.\nEnter quantity:`
    );

    if (raw === null) return;

    const quantity = Number(raw);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      window.alert("Please enter a positive whole number.");
      return;
    }

    const note = window.prompt("Add a note (optional):") ?? "";

    try {
      await sendRequest("/api/movements", "POST", {
        material_id: item.id,
        type,
        quantity,
        note,
      });

      window.location.reload();
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Could not update stock."
      );
    }
  }

  async function deleteMaterial(item: Material) {
    const confirmed = window.confirm(
      `Delete "${item.name}" from your inventory?`
    );

    if (!confirmed) return;

    try {
      await sendRequest(`/api/materials/${item.id}`, "DELETE");
      window.location.reload();
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Could not delete material."
      );
    }
  }

  const navItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Materials", icon: Package },
    { name: "Activity", icon: Activity },
  ];

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Boxes size={21} /></div>
          <div>
            <div className="brand-name">TechnoStock</div>
            <div className="brand-subtitle">TECHNOMAKER</div>
          </div>
          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "active" : ""}`}
                onClick={() => {
                  setActivePage(item.name);
                  setMobileMenu(false);
                }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot" />
            Inventory system active
          </div>
          <div className="sidebar-footer">Technomaker · 2026</div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        />
      )}

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>
            <div>
              <div className="breadcrumb">Workspace / {activePage}</div>
              <h1>{activePage}</h1>
            </div>
          </div>

          <div className="topbar-right">
            <div className="date-label">
              <span className="status-dot" />
              LIVE INVENTORY
            </div>
            <div className="avatar">T</div>
          </div>
        </header>

        <div className="content">
          {activePage === "Overview" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">INVENTORY OVERVIEW</div>
                  <h2>Good evening, team.</h2>
                  <p>Here&apos;s what&apos;s happening with your inventory.</p>
                </div>
                <button className="primary-button" onClick={openCreate}>
                  <Plus size={17} /> Add material
                </button>
              </div>

              <div className="stats-grid">
                <StatCard
                  icon={<Package size={19} />}
                  label="Material types"
                  value={totalTypes}
                  detail="Different materials"
                />
                <StatCard
                  icon={<Boxes size={19} />}
                  label="Total quantity"
                  value={totalQuantity}
                  detail="Items in inventory"
                />
                <StatCard
                  icon={<AlertTriangle size={19} />}
                  label="Low stock alerts"
                  value={lowStock}
                  detail="At or below minimum"
                  warning={lowStock > 0}
                />
                <StatCard
                  icon={<LayoutDashboard size={19} />}
                  label="Categories"
                  value={categoryCount}
                  detail="Active categories"
                />
              </div>

              <div className="section-heading">
                <div>
                  <h3>Inventory</h3>
                  <p>Manage and monitor your materials.</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActivePage("Materials")}
                >
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <MaterialTable
                materials={filteredMaterials.slice(0, 6)}
                onEdit={openEdit}
                onDelete={deleteMaterial}
                onStock={changeStock}
              />

              <div className="section-heading activity-heading">
                <div>
                  <h3>Recent activity</h3>
                  <p>The latest changes to your inventory.</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActivePage("Activity")}
                >
                  View history <ArrowUpRight size={15} />
                </button>
              </div>

              <ActivityList movements={movements.slice(0, 5)} />
            </>
          )}

          {activePage === "Materials" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">YOUR INVENTORY</div>
                  <h2>All materials</h2>
                  <p>Manage every material stored by Technomaker.</p>
                </div>
                <button className="primary-button" onClick={openCreate}>
                  <Plus size={17} /> Add material
                </button>
              </div>

              <div className="filter-bar">
                <div className="search-box">
                  <Search size={17} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search materials..."
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option>All categories</option>
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </div>

              <MaterialTable
                materials={filteredMaterials}
                onEdit={openEdit}
                onDelete={deleteMaterial}
                onStock={changeStock}
              />
              <p className="results-count">
                Showing {filteredMaterials.length} of {materials.length} materials
              </p>
            </>
          )}

          {activePage === "Activity" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">AUDIT TRAIL</div>
                  <h2>Activity history</h2>
                  <p>Track stock movements and inventory changes.</p>
                </div>
              </div>
              <ActivityList movements={movements} />
            </>
          )}

          <footer className="page-footer">
            <span>TECHNOSTOCK</span>
            <span>Built for Technomaker</span>
          </footer>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={() => setModalOpen(false)}>
          <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="eyebrow">{editing ? "EDIT ITEM" : "NEW ITEM"}</div>
                <h3>{editing ? "Update material" : "Add material"}</h3>
              </div>
              <button
                className="icon-button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveMaterial} className="material-form">
              <label>
                Material name
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="e.g. Ultrasonic Sensor"
                />
              </label>

              <div className="form-grid">
                <label>
                  Category
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                  >
                    {categories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Unit
                  <select
                    value={form.unit}
                    onChange={(event) =>
                      setForm({ ...form, unit: event.target.value })
                    }
                  >
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="pack">Pack</option>
                    <option value="set">Set</option>
                    <option value="m">Meter (m)</option>
                  </select>
                </label>
              </div>

              {!editing && (
                <label>
                  Initial quantity
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.quantity}
                    onChange={(event) =>
                      setForm({ ...form, quantity: event.target.value })
                    }
                  />
                </label>
              )}

              <label>
                Low stock threshold
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.min_quantity}
                  onChange={(event) =>
                    setForm({ ...form, min_quantity: event.target.value })
                  }
                />
              </label>

              <label>
                Description <span className="optional">(optional)</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Additional information..."
                />
              </label>

              {message && <div className="form-error">{message}</div>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button className="primary-button" disabled={loading}>
                  {loading ? "Saving..." : editing ? "Save changes" : "Create material"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
  detail,
  warning = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  detail: string;
  warning?: boolean;
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${warning ? "stat-warning" : ""}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value.toLocaleString()}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

function MaterialTable({
  materials,
  onEdit,
  onDelete,
  onStock,
}: {
  materials: Material[];
  onEdit: (item: Material) => void;
  onDelete: (item: Material) => void;
  onStock: (item: Material, type: "IN" | "OUT") => void;
}) {
  if (materials.length === 0) {
    return (
      <div className="empty-state">
        <Package size={28} />
        <h3>No materials found</h3>
        <p>Try another search or add your first material.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Material</th>
            <th>Category</th>
            <th>Quantity</th>
            <th>Status</th>
            <th className="actions-heading">Actions</th>
          </tr>
        </thead>
        <tbody>
          {materials.map((item) => {
            const isLow = item.quantity <= item.min_quantity;

            return (
              <tr key={item.id}>
                <td>
                  <div className="material-name">{item.name}</div>
                  <div className="material-description">
                    {item.description || "No description"}
                  </div>
                </td>
                <td><span className="category-tag">{item.category}</span></td>
                <td>
                  <span className="quantity-value">{item.quantity}</span>
                  <span className="quantity-unit"> {item.unit}</span>
                </td>
                <td>
                  <span className={`stock-status ${isLow ? "low" : "healthy"}`}>
                    <span /> {isLow ? "Low stock" : "In stock"}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      className="action-button add"
                      title="Add stock"
                      onClick={() => onStock(item, "IN")}
                    >
                      <ArrowDownLeft size={16} />
                    </button>
                    <button
                      className="action-button remove"
                      title="Remove stock"
                      onClick={() => onStock(item, "OUT")}
                    >
                      <ArrowUpRight size={16} />
                    </button>
                    <button
                      className="action-button"
                      title="Edit material"
                      onClick={() => onEdit(item)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="action-button delete"
                      title="Delete material"
                      onClick={() => onDelete(item)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ActivityList({ movements }: { movements: Movement[] }) {
  if (movements.length === 0) {
    return (
      <div className="empty-state">
        <Activity size={28} />
        <h3>No activity yet</h3>
        <p>Your inventory changes will appear here.</p>
      </div>
    );
  }

  return (
    <div className="activity-list">
      {movements.map((movement) => (
        <div className="activity-item" key={movement.id}>
          <div
            className={`activity-icon ${
              movement.movement_type === "IN"
                ? "activity-in"
                : movement.movement_type === "OUT"
                  ? "activity-out"
                  : ""
            }`}
          >
            {movement.movement_type === "IN" ? (
              <ArrowDownLeft size={17} />
            ) : movement.movement_type === "OUT" ? (
              <ArrowUpRight size={17} />
            ) : (
              <Package size={17} />
            )}
          </div>
          <div className="activity-info">
            <strong>{movement.material_name}</strong>
            <span>
              {movement.note || movement.movement_type.toLowerCase()}
            </span>
          </div>
          <div className="activity-right">
            <span className={`movement-type ${movement.movement_type.toLowerCase()}`}>
              {movement.movement_type}
              {["IN", "OUT"].includes(movement.movement_type)
                ? ` ${movement.quantity}`
                : ""}
            </span>
            <time>{formatDate(movement.created_at)}</time>
          </div>
        </div>
      ))}
    </div>
  );
}