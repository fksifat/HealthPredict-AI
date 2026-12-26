import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
export default function SettingsModal({
  onClose,
  apiKey,
  setApiKey,
  patientProfile,
  setPatientProfile,
}) {
  const dialog = useRef(null);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const key = form.get("key").trim();
    if (key && !/^[!-~]+$/.test(key)) {
      setError("Remove spaces or invalid characters from the key.");
      return;
    }
    setApiKey(key);
    setPatientProfile({
      name: form.get("name").trim(),
      age: form.get("age"),
      gender: form.get("gender"),
    });
    onClose();
  }
  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      className="rounded-2xl bg-white dark:bg-slate-900 dark:text-white backdrop:bg-slate-950/50 w-[min(460px,94vw)]"
      aria-label="Settings"
    >
      <form onSubmit={save} className="p-6 space-y-5 text-sm">
        <div className="flex items-center justify-between">
          <h2>Settings</h2>
          <button type="button" onClick={onClose} aria-label="Close settings">
            <X size={20} />
          </button>
        </div>
        <p className="caption">
          These defaults apply to new checks until you reload or sign out.
        </p>
        <label className="block">
          Patient name
          <input
            className="control w-full mt-1"
            name="name"
            maxLength={100}
            defaultValue={patientProfile.name}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            Age
            <input
              className="control w-full mt-1"
              name="age"
              type="number"
              min={0}
              max={125}
              defaultValue={patientProfile.age}
            />
          </label>
          <label>
            Gender
            <select
              className="control w-full mt-1"
              name="gender"
              defaultValue={patientProfile.gender}
            >
              {["Unspecified", "Male", "Female", "Other"].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          Gemini API key (optional)
          <input
            className="control w-full mt-1"
            autoComplete="off"
            type="password"
            name="key"
            defaultValue={apiKey}
            placeholder="Use the server key"
          />
        </label>
        <p className="caption">
          Gemini sends submitted data to Google. Use sample data only.{" "}
          <a
            className="action"
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
          >
            Manage keys
          </a>
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save changes</button>
        </div>
      </form>
    </dialog>
  );
}
