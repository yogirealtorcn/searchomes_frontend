import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../config";

const EMPTY = {
  title: "",
  area: "",
  city: "",
  price: "",
  beds: "",
  baths: "",
  sqft: "",
  propertyType: "Detached",
  description: "",
  imageUrl: "",
  published: true,
  showPrice: true,
  sortOrder: 0,
};

const inputClass =
  "mt-1 min-h-11 w-full min-w-0 scroll-my-24 rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:border-[#397DCD] focus:outline-none focus:ring-2 focus:ring-[#87BCFF]/50";

const AdminOffMarket = () => {
  const [token, setToken] = useState(
    () => localStorage.getItem("searchomes_admin_token") || ""
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState("");
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const headers = useCallback(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-Admin-Token": token,
    }),
    [token]
  );

  const load = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const [propertyRes, leadRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/admin/off-market`, { headers: headers() }),
        fetch(`${API_BASE_URL}/api/admin/off-market/leads`, { headers: headers() }),
      ]);
      const propertyData = await propertyRes.json();
      const leadData = await leadRes.json();
      if (!propertyRes.ok || !propertyData.success) {
        throw new Error(propertyData.message || "Could not load properties");
      }
      setProperties(propertyData.properties || []);
      setLeads(leadRes.ok && leadData.success ? leadData.leads || [] : []);
    } catch (err) {
      setError(err.message);
    }
  }, [headers, token]);

  useEffect(() => {
    load();
  }, [load]);

  const login = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/users/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!data.success || !data.token) {
        throw new Error(data.message || "Login failed");
      }
      localStorage.setItem("searchomes_admin_token", data.token);
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (property) => {
    setEditingId(property._id);
    setForm({
      title: property.title || "",
      area: property.area || "",
      city: property.city || "",
      price: property.price ?? "",
      beds: property.beds ?? "",
      baths: property.baths ?? "",
      sqft: property.sqft ?? "",
      propertyType: property.propertyType || "Detached",
      description: property.description || "",
      imageUrl: property.imageUrl || "",
      published: property.published !== false,
      showPrice: property.showPrice !== false,
      sortOrder: property.sortOrder ?? 0,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch(
        editingId
          ? `${API_BASE_URL}/api/admin/off-market/${editingId}`
          : `${API_BASE_URL}/api/admin/off-market`,
        {
          method: editingId ? "PUT" : "POST",
          headers: headers(),
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Save failed");
      }
      setForm(EMPTY);
      setEditingId("");
      setMessage(editingId ? "Property updated" : "Property added");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Remove this off-market property?")) return;
    setError("");
    const res = await fetch(`${API_BASE_URL}/api/admin/off-market/${id}`, {
      method: "DELETE",
      headers: headers(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setError(data.message || "Delete failed");
      return;
    }
    if (editingId === id) {
      setEditingId("");
      setForm(EMPTY);
    }
    await load();
  };

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <h1 className="text-2xl font-semibold">Off-market admin</h1>
        <form onSubmit={login} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-[#142333]">
            Admin email
            <input
              type="email"
              required
              autoComplete="username"
              autoCapitalize="none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-[#142333]">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </label>
          {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
          <button
            type="submit"
            className="min-h-11 w-full rounded-lg bg-[#24558F] px-3 py-2 text-base font-medium text-white"
          >
            Log in
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Off-market properties</h1>
          <p className="mt-1 text-sm text-gray-500">
            Published homes appear on the public landing page.{" "}
            <Link to="/off-market" className="inline-flex min-h-11 items-center text-[#397DCD] md:min-h-0">
              View page
            </Link>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem("searchomes_admin_token");
            setToken("");
          }}
          className="min-h-11 rounded-lg border px-4 py-1.5 text-sm"
        >
          Log out
        </button>
      </div>

      <form onSubmit={save} className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 p-4 sm:grid-cols-2 [&>label]:min-w-0">
        <h2 className="text-lg font-semibold sm:col-span-2">{editingId ? "Edit property" : "Add a property"}</h2>
        <label className="text-sm">
          Title
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-sm">
          Area shown publicly
          <input
            required
            value={form.area}
            onChange={(e) => setForm({ ...form, area: e.target.value })}
            placeholder="North York"
            className={inputClass}
          />
        </label>
        <label className="text-sm">
          City
          <input
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-sm">
          Property type
          <select
            value={form.propertyType}
            onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
            className={inputClass}
          >
            {["Detached", "Semi-Detached", "Townhouse", "Condo", "Other"].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Price
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-sm">
          Beds
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.beds}
            onChange={(e) => setForm({ ...form, beds: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-sm">
          Baths
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.baths}
            onChange={(e) => setForm({ ...form, baths: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-sm">
          Size (sqft)
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.sqft}
            onChange={(e) => setForm({ ...form, sqft: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Image URL
          <input
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            inputMode="url"
            autoCapitalize="none"
            placeholder="https://"
            className={inputClass}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Public description
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#24558F]"
            checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })}
          />
          Published
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#24558F]"
            checked={form.showPrice}
            onChange={(e) => setForm({ ...form, showPrice: e.target.checked })}
          />
          Show price
        </label>
        {error ? <p role="alert" className="text-sm text-red-600 sm:col-span-2">{error}</p> : null}
        {message ? <p role="status" className="text-sm text-[#24558F] sm:col-span-2">{message}</p> : null}
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="min-h-11 flex-1 rounded-lg bg-[#24558F] px-4 py-2 text-sm font-medium text-white disabled:opacity-60 sm:flex-none"
          >
            {saving ? "Saving…" : editingId ? "Update property" : "Add property"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={() => {
                setEditingId("");
                setForm(EMPTY);
              }}
              className="min-h-11 rounded-lg border px-4 py-2 text-sm"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <h2 className="mb-3 mt-10 text-lg font-semibold">
        {properties.length} properties
      </h2>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="admin-table min-w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">Title</th>
              <th className="px-3 py-2">Area</th>
              <th className="px-3 py-2">Price</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {properties.map((property) => (
              <tr key={property._id} className="border-t">
                <td data-label="Title" className="px-3 py-2">{property.title}</td>
                <td data-label="Area" className="px-3 py-2">
                  {[property.area, property.city].filter(Boolean).join(", ")}
                </td>
                <td data-label="Price" className="px-3 py-2">
                  {property.showPrice && property.price != null
                    ? `$${Number(property.price).toLocaleString()}`
                    : "Hidden"}
                </td>
                <td data-label="Status" className="px-3 py-2">{property.published ? "Live" : "Hidden"}</td>
                <td className="admin-actions px-3 py-2">
                  <div className="flex items-center justify-between gap-6 md:justify-end">
                    <button type="button" onClick={() => edit(property)} aria-label={`Edit ${property.title}`} className="min-h-11 rounded-lg border border-[#d7dee6] px-4 font-medium text-[#24558F]">
                      Edit
                    </button>
                    <button type="button" onClick={() => remove(property._id)} aria-label={`Delete ${property.title}`} className="min-h-11 px-3 text-red-600">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-10 text-lg font-semibold">Leads and ad attribution</h2>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="admin-table min-w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">When</th>
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Property</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">Campaign</th>
              <th className="px-3 py-2">fbclid</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-gray-500" colSpan={6}>
                  No requests yet.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead._id} className="border-t align-top">
                  <td data-label="When" className="px-3 py-2 md:whitespace-nowrap">
                    {lead.createdAt ? new Date(lead.createdAt).toLocaleString() : ""}
                  </td>
                  <td data-label="Contact" className="px-3 py-2">
                    <div>{lead.name}</div>
                    <div className="text-gray-500">{lead.email}</div>
                    <div className="text-gray-500">{lead.phone}</div>
                  </td>
                  <td data-label="Property" className="px-3 py-2">{lead.propertyTitle || "General list"}</td>
                  <td data-label="Source" className="px-3 py-2">
                    {[lead.utm_source, lead.utm_medium].filter(Boolean).join(" / ") || "—"}
                  </td>
                  <td data-label="Campaign" className="px-3 py-2">{lead.utm_campaign || "—"}</td>
                  <td data-label="fbclid" className="px-3 py-2 md:max-w-[10rem] md:truncate" title={lead.fbclid || ""}>
                    {lead.fbclid || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminOffMarket;
