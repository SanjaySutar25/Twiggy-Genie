"use client";
import { useEffect, useRef, useState } from "react";
import { api, apiUpload } from "../lib/api";
import ProfileFields, { EMPTY, DIETS } from "./profile-fields";

export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export function validatePhotoFile(file) {
  if (!file) return "Please choose an image file.";
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return "Only JPEG, PNG, and WebP images are allowed.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return "Image must be 5 MB or smaller.";
  }
  return null;
}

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
const CameraIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
    <circle cx="12" cy="13" r="4"/>
  </svg>
);
const UploadIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17 8 12 3 7 8"/>
    <line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const SpinnerIcon = ({ size = 16 }) => (
  <svg className="tw-spin" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="12" cy="12" r="10" strokeOpacity=".3"/>
    <path d="M12 2a10 10 0 0 1 10 10"/>
  </svg>
);

const RELATIONSHIPS = ["Self", "Parent", "Friend", "Partner", "Other"];

const PROFILE_EMPTY = {
  ...EMPTY,
  profile_name: "",
  relationship: "Parent",
};

/* ── Reusable profile avatar with default fallback ── */
export function ProfileAvatar({ name = "?", photoUrl = null, size = 36, active = true, style = {} }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  const initial = (name?.trim()?.[0] || "?").toUpperCase();
  const showImage = Boolean(photoUrl) && !failed;

  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        flexShrink: 0,
        overflow: "hidden",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: active
          ? "linear-gradient(135deg,#FF6B35,#E55A25)"
          : "linear-gradient(135deg,#777,#555)",
        color: "#fff",
        fontWeight: 700,
        fontSize: Math.max(10, Math.round(size * 0.4)),
        border: showImage ? "1.5px solid #ECEAE6" : "none",
        ...style,
      }}
    >
      {showImage ? (
        <img
          src={photoUrl}
          alt={`${name || "Profile"} photo`}
          width={size}
          height={size}
          onError={() => setFailed(true)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        initial
      )}
    </span>
  );
}

/* ── Reusable upload / camera / preview / remove control ── */
export function ProfilePhotoControl({
  token,
  profile,
  onUpdated,
  stagedFile = null,
  onStageFile,
  onClearStaged,
  size = 68,
}) {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [previewUrl, setPreviewUrl] = useState(null);

  // Create & revoke temporary object URLs cleanly when staging or uploading.
  useEffect(() => {
    if (!stagedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(stagedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [stagedFile]);

  const currentUrl = previewUrl || profile?.photo_url || null;
  const hasPhoto = Boolean(previewUrl || profile?.photo_path || profile?.photo_url);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setSuccess("");
    const validationError = validatePhotoFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    // Creating a new profile: preview locally and upload once profile id exists.
    if (!profile?.id) {
      onStageFile?.(file);
      return;
    }

    // Immediate local preview while uploading.
    const tempUrl = URL.createObjectURL(file);
    setPreviewUrl(tempUrl);
    setBusy(true);
    try {
      const updated = await apiUpload(`/api/profiles/${profile.id}/photo`, { token, file });
      onUpdated?.(updated);
      setSuccess("Photo updated");
      setTimeout(() => setSuccess(""), 2500);
    } catch (e) {
      setError(e.message || "Could not upload photo.");
    } finally {
      setBusy(false);
      setPreviewUrl(null);
      URL.revokeObjectURL(tempUrl);
    }
  }

  async function handleRemove() {
    setError("");
    setSuccess("");
    if (!profile?.id) {
      onClearStaged?.();
      return;
    }
    setBusy(true);
    try {
      const updated = await api(`/api/profiles/${profile.id}/photo`, { token, method: "DELETE" });
      onUpdated?.(updated);
      setSuccess("Photo removed");
      setTimeout(() => setSuccess(""), 2500);
    } catch (e) {
      setError(e.message || "Could not remove photo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          <ProfileAvatar
            name={profile?.profile_name || "?"}
            photoUrl={currentUrl}
            size={size}
            active={profile?.is_active ?? true}
          />
          {busy && (
            <div
              aria-label="Uploading photo"
              style={{
                position: "absolute", inset: 0, borderRadius: "50%",
                background: "rgba(0,0,0,0.45)", color: "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <SpinnerIcon size={20} />
            </div>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="tw-btn-outline"
              style={{ padding: "6px 11px", fontSize: 12 }}
            >
              <UploadIcon /> {hasPhoto ? "Change" : "Upload"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => cameraRef.current?.click()}
              className="tw-btn-outline"
              style={{ padding: "6px 11px", fontSize: 12 }}
            >
              <CameraIcon /> Camera
            </button>
            {hasPhoto && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRemove}
                className="tw-btn-danger"
                style={{ padding: "6px 11px", fontSize: 12 }}
              >
                <TrashIcon /> Remove
              </button>
            )}
          </div>
          <p style={{ fontSize: 10.5, color: "#888", marginTop: 5 }}>
            JPEG, PNG, or WebP · max 5 MB
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          style={{ display: "none" }}
          aria-label="Upload profile photo"
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="user"
          onChange={handleFile}
          style={{ display: "none" }}
          aria-label="Capture profile photo with camera"
        />
      </div>

      {error && (
        <p role="alert" style={{ fontSize: 11.5, color: "#D93025", background: "#FDECEA", borderRadius: 8, padding: "6px 10px" }}>
          {error}
        </p>
      )}
      {success && (
        <p role="status" style={{ fontSize: 11.5, color: "#239B70", display: "flex", alignItems: "center", gap: 4 }}>
          <CheckIcon /> {success}
        </p>
      )}
    </div>
  );
}

/* ── Active profile pill shown at top of sidebar ── */
export function ActiveProfileBadge({ profiles, onManage }) {
  const active = profiles?.find((p) => p.is_active);
  if (!active) return null;
  return (
    <button
      onClick={onManage}
      style={{
        display: "flex", alignItems: "center", gap: 8,
        background: "#FFF0EB", border: "1px solid rgba(255,107,53,.25)",
        borderRadius: 10, padding: "6px 10px", cursor: "pointer",
        marginBottom: 12, width: "100%", textAlign: "left",
      }}
    >
      <ProfileAvatar name={active.profile_name} photoUrl={active.photo_url} size={28} active />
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
export default function ProfilesPanel({ token, profiles, setProfiles, onActivated, onClose }) {
  const [view, setView] = useState("list"); // "list" | "new" | "edit"
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...PROFILE_EMPTY });
  const [stagedFile, setStagedFile] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [activatingId, setActivatingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function reload() {
    try {
      const data = await api("/api/profiles", { token });
      setProfiles(data || []);
    } catch (e) { setNotice(e.message); }
  }

  function applyUpdatedProfile(updated) {
    if (!updated) return;
    setProfiles((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditing((prev) => (prev && prev.id === updated.id ? updated : prev));
  }

  function openNew() {
    setForm({ ...PROFILE_EMPTY });
    setEditing(null);
    setStagedFile(null);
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
    setStagedFile(null);
    setNotice("");
    setView("edit");
  }

  async function save() {
    if (!form.profile_name.trim()) { setNotice("Profile name is required."); return; }
    setBusy(true); setNotice("");
    try {
      const payload = {
        profile_name: form.profile_name.trim(),
        relationship:  form.relationship || "Other",
        diet:          form.diet,
        allergens:     form.allergens || [],
        city:          form.city || null,
        address:       form.address || "",
        budget:        form.budget || null,
      };
      if (view === "new") {
        const created = await api("/api/profiles", { token, method: "POST", body: payload });
        if (stagedFile && created?.id) {
          try {
            await apiUpload(`/api/profiles/${created.id}/photo`, { token, file: stagedFile });
          } catch (uploadErr) {
            await reload();
            setStagedFile(null);
            setEditing(created);
            setView("edit");
            setNotice(`Profile created, but photo upload failed: ${uploadErr.message}`);
            setBusy(false);
            return;
          }
        }
      } else {
        await api(`/api/profiles/${editing.id}`, { token, method: "PUT", body: payload });
      }
      setStagedFile(null);
      await reload();
      setView("list");
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  async function activate(id) {
    if (busy || activatingId !== null) return;
    setActivatingId(id);
    setBusy(true);
    setNotice("");
    try {
      const updated = await api(`/api/profiles/${id}/activate`, { token, method: "POST" });
      if (updated?.id) {
        setProfiles((prev) =>
          prev.map((item) =>
            item.id === updated.id
              ? { ...item, ...updated, is_active: true }
              : { ...item, is_active: false }
          )
        );
        onActivated?.(updated);
      } else {
        await reload();
        onActivated?.(null);
      }
    } catch (e) {
      setNotice(e.message || "Could not switch profile.");
    } finally {
      setActivatingId(null);
      setBusy(false);
    }
  }

  async function doDelete(id) {
    setBusy(true); setNotice("");
    try {
      const target = profiles.find((item) => item.id === id);
      await api(`/api/profiles/${id}`, { token, method: "DELETE" });
      await reload();
      setConfirmDelete(null);
      if (target?.is_active) onActivated?.(null);
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  /* ── Form view (new / edit) ── */
  if (view === "new" || view === "edit") {
    return (
      <div>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <button onClick={() => { setStagedFile(null); setView("list"); }}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#777", padding: 0, display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
            ← Back
          </button>
          <h3 style={{ fontWeight: 700, fontSize: 15, margin: 0 }}>
            {view === "new" ? "New Profile" : `Edit "${editing?.profile_name}"`}
          </h3>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Photo uploader */}
          <div style={{
            background: "#FAF9F6", border: "1px solid #ECEAE6",
            borderRadius: 12, padding: 12,
          }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#777", marginBottom: 8, textTransform: "uppercase", letterSpacing: ".06em" }}>
              Profile Photo
            </label>
            <ProfilePhotoControl
              token={token}
              profile={view === "edit" ? editing : { profile_name: form.profile_name || "?", is_active: true }}
              onUpdated={applyUpdatedProfile}
              stagedFile={stagedFile}
              onStageFile={setStagedFile}
              onClearStaged={() => setStagedFile(null)}
            />
          </div>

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
              {(RELATIONSHIPS.includes(form.relationship)
                ? RELATIONSHIPS
                : [form.relationship, ...RELATIONSHIPS]
              ).filter(Boolean).map((r) => <option key={r}>{r}</option>)}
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
          <PlusIcon /> Add Profile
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
          {profiles.map((p) => {
            const isSwitching = activatingId === p.id;
            return (
            <div
              key={p.id}
              onClick={() => { if (!p.is_active && !busy) activate(p.id); }}
              role={!p.is_active ? "button" : undefined}
              tabIndex={!p.is_active ? 0 : undefined}
              onKeyDown={(e) => {
                if (!p.is_active && !busy && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  activate(p.id);
                }
              }}
              style={{
                background: p.is_active ? "#FFF0EB" : "#fff",
                border: `1px solid ${p.is_active ? "rgba(255,107,53,.35)" : "#ECEAE6"}`,
                borderRadius: 12, padding: "12px 14px",
                cursor: p.is_active || busy ? "default" : "pointer",
                transition: "all .15s",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ProfileAvatar name={p.profile_name} photoUrl={p.photo_url} size={40} active={p.is_active} />

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: "#202124" }}>
                      {p.profile_name}
                    </span>
                    {p.relationship && (
                      <span style={{ fontSize: 10, color: "#777", background: "#F5F4F1",
                        borderRadius: 99, padding: "1px 7px" }}>
                        {p.relationship}
                      </span>
                    )}
                    {p.is_default && (
                      <span style={{ fontSize: 10, color: "#14432a", background: "#DCE8DC",
                        borderRadius: 99, padding: "1px 7px", fontWeight: 600 }}>
                        Default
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
                <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                  {!p.is_active && (
                    <button
                      type="button"
                      onClick={() => activate(p.id)}
                      disabled={busy}
                      title="Switch to this profile"
                      style={{ height: 28, borderRadius: 7, border: "1px solid rgba(35,155,112,.35)",
                        background: "#E6F4EF", display: "inline-flex", alignItems: "center", gap: 4,
                        padding: "0 9px", cursor: busy ? "not-allowed" : "pointer",
                        color: "#1B7A58", fontSize: 11, fontWeight: 700 }}>
                      {isSwitching ? <SpinnerIcon size={12} /> : <CheckIcon />}
                      {isSwitching ? "…" : "Switch"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    disabled={busy}
                    title="Edit profile"
                    style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #ECEAE6",
                      background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: busy ? "not-allowed" : "pointer", color: "#555" }}>
                    <EditIcon />
                  </button>
                  {!p.is_default && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(p)}
                      disabled={busy}
                      title="Delete profile"
                      style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #ECEAE6",
                        background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                        cursor: busy ? "not-allowed" : "pointer", color: "#D93025" }}>
                      <TrashIcon />
                    </button>
                  )}
                </div>
              </div>
            </div>
            );
          })}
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
