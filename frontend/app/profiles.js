"use client";
import { useState } from "react";
import ProfileFields, { EMPTY, DIETS } from "./profile-fields";

/* ── tiny icons ── */
const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const EditIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14H6L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
    <path d="M9 6V4h6v2"/>
  </svg>
);
const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);
const UserIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const RELATIONSHIPS = ["Me", "Parent", "Partner", "Friend", "Child", "Colleague", "Other"];

const PROFILE_EMPTY = {
  ...EMPTY,
  profile_name: "",
  relationship: "Me",
};

/* ── Active profile pill shown at top of sidebar ── */
export function ActiveProfileBadge({ profiles, onManage }) {
  const active = profiles?.find((p) => p.is_active);
  if (!active) return null;
  return (
    <button
      onClick={onManage}
      style={{
        display: "flex", alignItems: "center", gap: 7,
        background: "#FFF0EB", border: "1px solid rgba(255,107,53,.25)",
        borderRadius: 10, padding: "6px 10px", cursor: "pointer",
        marginBottom: 12, width: "100%", textAlign: "left",
      }}
    >
      <span style={{
        width: 26, height: 26, borderRadius: "50%",
        background: "linear-gradient(135deg,#FF6B35,#E55A25)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontSize: 11, fontWeight: 700, flexShrink: 0,
      }}>
        {active.profile_name[0].toUpperCase()}
      </span>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#202124",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {active.profile_name}
        </p>
        <p style={{ fontSize: 10, color: "#777" }}>
          {DIETS[active.diet] || active.diet}
          {active.allergens?.length > 0 && ` · ${active.allergens.length} allergen${active.allergens.length !== 1 ? "s" : ""}`}
        </p>
      </div>
      <span style={{ marginLeft: "auto", fontSize: 10, color: "#FF6B35", fontWeight: 600, flexShrink: 0 }}>
        Switch
      </span>
    </button>
  );
}

/* ── Main profiles panel ── */
export default function ProfilesPanel({ token, profiles, setProfiles, onClose }) {
  const [view, setView] = useState("list"); // "list" | "new" | "edit"
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...PROFILE_EMPTY });
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  async function req(method, path, body) {
    const r = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 204) return null;
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.detail || d.message || `Error ${r.status}`);
    return d;
  }

  async function reload() {
    try {
      const data = await req("GET", "/api/profiles");
      setProfiles(data);
    } catch (e) { setNotice(e.message); }
  }

  function openNew() {
    setForm({ ...PROFILE_EMPTY });
    setEditing(null);
    setNotice("");
    setView("new");
  }

  function openEdit(p) {
    setForm({
      profile_name: p.profile_name,
      relationship:  p.relationship,
      diet:          p.diet,
      allergens:     p.allergens || [],
      city:          p.city || "Bengaluru",
      address:       p.address || "",
      budget:        p.budget || null,
    });
    setEditing(p);
    setNotice("");
    setView("edit");
  }

  async function save() {
    if (!form.profile_name.trim()) { setNotice("Profile name is required."); return; }
    setBusy(true); setNotice("");
    try {
      const payload = {
        profile_name: form.profile_name.trim(),
        relationship:  form.relationship || "Me",
        diet:          form.diet,
        allergens:     form.allergens || [],
        city:          form.city || null,
        address:       form.address || "",
        budget:        form.budget || null,
      };
      if (view === "new") {
        await req("POST", "/api/profiles", payload);
      } else {
        await req("PUT", `/api/profiles/${editing.id}`, payload);
      }
      await reload();
      setView("list");
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  async function activate(id) {
    setBusy(true); setNotice("");
    try {
      await req("POST", `/api/profiles/${id}/activate`);
      await reload();
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  async function doDelete(id) {
    setBusy(true); setNotice("");
    try {
      await req("DELETE", `/api/profiles/${id}`);
      await reload();
      setConfirmDelete(null);
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  /* ── Form view (new / edit) ── */
  if (view === "new" || view === "edit") {
    return (
      <div>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <button onClick={() => setView("list")}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#777", padding: 0, display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
            ← Back
          </button>
          <h3 style={{ fontWeight: 700, fontSize: 15, margin: 0 }}>
            {view === "new" ? "New Profile" : `Edit "${editing?.profile_name}"`}
          </h3>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Profile name */}
          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#777", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em" }}>
              Profile Name
            </label>
            <input
              type="text" placeholder="e.g. Me, Parents, Girlfriend"
              value={form.profile_name}
              onChange={(e) => setForm({ ...form, profile_name: e.target.value })}
            />
          </div>

          {/* Relationship */}
          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#777", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em" }}>
              Relationship
            </label>
            <select value={form.relationship}
              onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
              {RELATIONSHIPS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>

          {/* Rest of profile fields (diet, allergens, city, address, budget) */}
          <ProfileFields
            value={form}
            onChange={(v) => setForm({ ...form, ...v, profile_name: form.profile_name, relationship: form.relationship })}
          />

          {notice && (
            <p style={{ fontSize: 12, color: "#D93025", background: "#FDECEA", borderRadius: 8, padding: "8px 10px" }}>
              {notice}
            </p>
          )}

          <button onClick={save} disabled={busy}
            className="tw-btn" style={{ width: "100%", padding: "11px 0" }}>
            {busy ? "Saving…" : view === "new" ? "Create Profile" : "Save Changes"}
          </button>
        </div>
      </div>
    );
  }

  /* ── List view ── */
  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <h3 style={{ fontWeight: 700, fontSize: 15, margin: 0 }}>My Profiles</h3>
        <button onClick={openNew} className="tw-btn-sm"
          style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", fontSize: 12 }}>
          <PlusIcon /> New
        </button>
      </div>

      {notice && (
        <p style={{ fontSize: 12, color: "#D93025", background: "#FDECEA", borderRadius: 8, padding: "8px 10px", marginBottom: 10 }}>
          {notice}
        </p>
      )}

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 200,
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 340, width: "100%",
            boxShadow: "0 8px 32px rgba(0,0,0,.18)" }}>
            <h4 style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>Delete profile?</h4>
            <p style={{ fontSize: 13, color: "#777", marginBottom: 20 }}>
              "{confirmDelete.profile_name}" will be permanently deleted. This cannot be undone.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmDelete(null)} className="tw-btn-outline" style={{ flex: 1 }}>
                Cancel
              </button>
              <button onClick={() => doDelete(confirmDelete.id)} disabled={busy}
                className="tw-btn-danger" style={{ flex: 1 }}>
                {busy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile cards */}
      {profiles.length === 0 ? (
        <div style={{ textAlign: "center", padding: "24px 0" }}>
          <p style={{ fontSize: 28, marginBottom: 6 }}>👤</p>
          <p style={{ fontSize: 13, color: "#777" }}>No profiles yet.</p>
          <p style={{ fontSize: 11.5, color: "#AAAAAA", marginTop: 3 }}>
            Create profiles for different family members or friends.
          </p>
          <button onClick={openNew} className="tw-btn" style={{ marginTop: 14, padding: "9px 18px", fontSize: 13 }}>
            Create First Profile
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {profiles.map((p) => (
            <div key={p.id} style={{
              background: p.is_active ? "#FFF0EB" : "#fff",
              border: `1px solid ${p.is_active ? "rgba(255,107,53,.35)" : "#ECEAE6"}`,
              borderRadius: 12, padding: "12px 14px",
              transition: "all .15s",
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                {/* Avatar */}
                <div style={{
                  width: 36, height: 36, borderRadius: "50%", flexShrink: 0,
                  background: p.is_active
                    ? "linear-gradient(135deg,#FF6B35,#E55A25)"
                    : "linear-gradient(135deg,#777,#555)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontWeight: 700, fontSize: 14,
                }}>
                  {p.profile_name[0].toUpperCase()}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: "#202124" }}>
                      {p.profile_name}
                    </span>
                    {p.relationship && p.relationship !== "Me" && (
                      <span style={{ fontSize: 10, color: "#777", background: "#F5F4F1",
                        borderRadius: 99, padding: "1px 7px" }}>
                        {p.relationship}
                      </span>
                    )}
                    {p.is_active && (
                      <span style={{ fontSize: 10, color: "#FF6B35", background: "#FFF0EB",
                        border: "1px solid rgba(255,107,53,.3)", borderRadius: 99, padding: "1px 7px",
                        fontWeight: 600 }}>
                        Active
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 11, color: "#777", marginTop: 2 }}>
                    {DIETS[p.diet] || p.diet}
                    {p.allergens?.length > 0 && ` · avoids ${p.allergens.join(", ")}`}
                  </p>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                  {!p.is_active && (
                    <button onClick={() => activate(p.id)} disabled={busy}
                      title="Set as active"
                      style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #ECEAE6",
                        background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                        cursor: "pointer", color: "#239B70" }}>
                      <CheckIcon />
                    </button>
                  )}
                  <button onClick={() => openEdit(p)}
                    title="Edit profile"
                    style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #ECEAE6",
                      background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", color: "#555" }}>
                    <EditIcon />
                  </button>
                  <button onClick={() => setConfirmDelete(p)} disabled={busy}
                    title="Delete profile"
                    style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #ECEAE6",
                      background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", color: "#D93025" }}>
                    <TrashIcon />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {onClose && (
        <button onClick={onClose} className="tw-btn-ghost"
          style={{ width: "100%", marginTop: 14, fontSize: 12 }}>
          Close
        </button>
      )}
    </div>
  );
}
