import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CircleAlert, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import Avatar from "../components/Avatar.jsx";
import ImageKitUpload from "../components/ImageKitUpload.jsx";
import { formatDate } from "../utils/format.js";

function detailsFromUser(user) {
  return {
    name: user?.name || "",
    email: user?.email || "",
    headline: user?.headline || "",
    bio: user?.bio || "",
    avatarUrl: user?.avatarUrl || "",
  };
}

export default function Account() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState(() => detailsFromUser(user));
  const [saved, setSaved] = useState(() => detailsFromUser(user));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next = detailsFromUser(user);
    setForm(next);
    setSaved(next);
  }, [user?._id]);

  const dirty = ["name", "headline", "bio", "avatarUrl"].some(
    (key) => form[key] !== saved[key],
  );
  const heading = user?.role === "educator" ? "Educator studio" : "My learning";
  const homePath = user?.role === "educator" ? "/educator" : "/dashboard";

  const updateField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setError("");
  };

  const handleReset = () => {
    setForm(saved);
    setError("");
  };

  const handleAvatarUploaded = async (result) => {
    const url = result?.url || "";
    if (!url) {
      setError("The upload did not return an image link. Try again.");
      return;
    }
    setError("");
    const previous = form;
    setForm({ ...previous, avatarUrl: url });
    try {
      const updated = await updateProfile({ avatarUrl: url });
      setSaved(detailsFromUser(updated));
      // Keep any other unsaved edits in the form.
      setForm({ ...previous, avatarUrl: url });
      toast.success("Profile picture updated.");
    } catch (err) {
      setForm(previous);
      setError(err.message || "Could not save your profile picture.");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const next = {
      name: form.name.trim(),
      headline: form.headline.trim(),
      bio: form.bio.trim(),
      avatarUrl: form.avatarUrl.trim(),
    };

    if (next.name.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (next.name.length > 80) {
      setError("Name cannot be longer than 80 characters.");
      return;
    }
    if (next.avatarUrl && !/^https?:\/\//i.test(next.avatarUrl)) {
      setError("Avatar URL must start with http:// or https://.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile(next);
      const clean = detailsFromUser(updated);
      setForm(clean);
      setSaved(clean);
      toast.success("Your account details are saved.");
    } catch (err) {
      setError(err.message || "Could not save your account details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-paper pb-4 pt-8 sm:pt-10">
      <div className="wrap">
        <header className="page-head">
          <div>
            <span className="eyebrow">Account</span>
            <h1>Your account.</h1>
            <p>Check your details and edit the information shown on your profile.</p>
          </div>
          <Link to={homePath} className="btn btn-ghost max-sm:w-full">
            <ArrowLeft size={17} aria-hidden="true" /> Back to {heading}
          </Link>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 min-[901px]:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="panel min-[901px]:sticky min-[901px]:top-[92px]" aria-label="Profile preview">
            <div className="mb-3 flex items-center justify-between gap-3">
              <Avatar name={form.name || user?.name} src={form.avatarUrl} size="xl" />
              <span className="role-chip">{user?.role === "educator" ? "Educator" : "Student"}</span>
            </div>
            <h2 className="break-words font-heading text-[1.25rem] font-bold leading-tight tracking-[-0.025em] text-ink">
              {form.name || "Your name"}
            </h2>
            <p className="mt-0.5 break-words text-[0.8rem] font-semibold text-primary-dark">
              {form.headline || "Add a short headline about yourself."}
            </p>
            <p className="mt-3 break-words text-[0.84rem] leading-[1.65] text-muted">
              {form.bio || "No bio yet. Tell other learners a little about you."}
            </p>
            <dl className="mt-5 grid gap-3 border-t border-line pt-4">
              <div className="min-w-0">
                <dt className="text-[0.64rem] font-bold uppercase tracking-[0.08em] text-muted-2">Email</dt>
                <dd className="mt-0.5 break-words text-[0.82rem] text-ink">{user?.email}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[0.64rem] font-bold uppercase tracking-[0.08em] text-muted-2">Member since</dt>
                <dd className="mt-0.5 text-[0.82rem] text-ink">{formatDate(user?.createdAt)}</dd>
              </div>
            </dl>
          </aside>

          <section className="panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Edit details</span>
                <h2>Account information</h2>
              </div>
              <span className="panel-hint">Changes appear on your profile</span>
            </div>

            {error && (
              <div className="form-alert" role="alert">
                <CircleAlert size={18} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="account-name">Full name</label>
                  <input
                    id="account-name"
                    type="text"
                    value={form.name}
                    onChange={updateField("name")}
                    placeholder="e.g. Alex Morgan"
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="account-email">Email address</label>
                  <input
                    id="account-email"
                    type="email"
                    value={form.email}
                    readOnly
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="bg-surface-soft text-muted"
                  />
                  <p className="hint">Your email is managed by Clerk. Change it from your Clerk account.</p>
                </div>
              </div>

              <div className="field">
                <label htmlFor="account-headline">
                  Headline
                  <span className="label-hint">{form.headline.length}/100</span>
                </label>
                <input
                  id="account-headline"
                  type="text"
                  value={form.headline}
                  onChange={updateField("headline")}
                  placeholder="e.g. Lifelong learner and front-end developer"
                  maxLength={100}
                />
              </div>

              <div className="field">
                <label htmlFor="account-bio">
                  Bio
                  <span className="label-hint">{form.bio.length}/600</span>
                </label>
                <textarea
                  id="account-bio"
                  value={form.bio}
                  onChange={updateField("bio")}
                  placeholder="Share a short bio about what you are learning or teaching."
                  maxLength={600}
                  rows={5}
                />
              </div>

              <div className="field">
                <label htmlFor="account-avatar">Profile picture</label>
                <ImageKitUpload
                  kind="image"
                  authPath="/imagekit/avatar-auth"
                  folder="/forma/avatars"
                  label="Upload photo from your device"
                  compact
                  disabled={saving}
                  onUploaded={handleAvatarUploaded}
                />
                <input
                  id="account-avatar"
                  type="url"
                  value={form.avatarUrl}
                  onChange={updateField("avatarUrl")}
                  placeholder="https://example.com/your-photo.jpg"
                  autoComplete="url"
                />
                <p className="hint">
                  Upload a JPG, PNG, WebP or GIF under 5 MB, or paste an image
                  link that starts with http:// or https://. The picture is
                  saved right after the upload. Leave the field empty to use
                  your initials.
                </p>
              </div>

              <div className="mt-1 flex flex-wrap justify-end gap-2.5 max-sm:flex-col-reverse">
                <button
                  type="button"
                  className="btn btn-ghost max-sm:w-full"
                  onClick={handleReset}
                  disabled={!dirty || saving}
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="btn btn-primary max-sm:w-full"
                  disabled={!dirty || saving}
                >
                  <Save size={17} aria-hidden="true" />
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
