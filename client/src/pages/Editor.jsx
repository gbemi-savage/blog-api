import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createPost,
  getMyPosts,
  updatePost,
  publishPost,
  getPostAttachments,
  uploadAttachments,
  deleteAttachment
} from "../api/posts";
import styles from "./Editor.module.css";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Editor() {
  const { postId } = useParams();
  const isNew = postId === "new";
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [savedPostId, setSavedPostId] = useState(null);

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isNew) return;

    let active = true;

    async function loadEditor() {
      try {
        const data = await getMyPosts({ page: "1", limit: "50" });
        const post = (data.posts || []).find(
          (item) => item.id === postId
        );

        if (!post) {
          throw new Error("Post not found in your posts.");
        }

        const attachmentData = await getPostAttachments(postId);

        if (!active) return;

        setTitle(post.title);
        setContent(post.content);
        setAttachments(attachmentData.attachments || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEditor();

    return () => {
      active = false;
    };
  }, [postId, isNew]);

  function handleFileSelection(event) {
    const incoming = Array.from(event.target.files || []);
    event.target.value = "";

    if (!incoming.length) return;

    const availableSlots = MAX_FILES - attachments.length - selectedFiles.length;

    if (incoming.length > availableSlots) {
      setError(`You can attach a maximum of ${MAX_FILES} files.`);
      return;
    }

    for (const file of incoming) {
      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name} exceeds the 10 MB file limit.`);
        return;
      }
    }

    setError("");
    setSelectedFiles((current) => [...current, ...incoming]);
  }

  function removeSelectedFile(index) {
    setSelectedFiles((current) =>
      current.filter((_, fileIndex) => fileIndex !== index)
    );
  }

  async function removeExistingAttachment(attachment) {
    const confirmed = window.confirm(
      `Delete "${attachment.originalName}"?`
    );

    if (!confirmed) return;

    setDeletingId(attachment.id);
    setError("");

    try {
      await deleteAttachment(attachment.id);

      setAttachments((current) =>
        current.filter((item) => item.id !== attachment.id)
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function save(shouldPublish = false) {
    setSaving(true);
    setError("");

    try {
      if (!title.trim() || !content.trim()) {
        throw new Error("Please enter both a title and some content.");
      }

      const details = {
        title: title.trim(),
        content: content.trim()
      };

      let id = savedPostId || (isNew ? null : postId);

      if (!id) {
        const data = await createPost(details);
        id = data.post?.id || data.id;

        if (!id) {
          throw new Error("The server did not return the new post ID.");
        }

        // Keep the draft ID if a later upload fails, so retrying
        // does not create another draft.
        setSavedPostId(id);
      } else {
        await updatePost(id, details);
      }

      if (selectedFiles.length) {
        await uploadAttachments(id, selectedFiles);
        setSelectedFiles([]);

        const attachmentData = await getPostAttachments(id);
        setAttachments(attachmentData.attachments || []);
      }

      if (shouldPublish) {
        await publishPost(id);
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="page-message">Loading editor...</p>;
  }

  return (
    <main className="container">
      <div className={styles.top}>
        <div>
          <p className="eyebrow">YOUR WRITING SPACE</p>
          <h1>{isNew ? "Write a new post" : "Edit your post"}</h1>
        </div>
        <Link to="/dashboard">← Dashboard</Link>
      </div>

      <section className={styles.editor}>
        <label>
          Title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Give your story a title"
            maxLength="200"
          />
        </label>

        <label>
          Article
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Start writing your story..."
            rows="18"
          />
        </label>

        <section className={styles.attachments}>
          <div>
            <h2>Attachments</h2>
            <p>
              Add up to {MAX_FILES} files. Each file must be 10 MB or smaller.
              Supported formats: JPG, PNG, WebP, PDF and TXT.
            </p>
          </div>

          <label className={styles.filePicker}>
            Select files
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.pdf,.txt"
              onChange={handleFileSelection}
              disabled={
                attachments.length + selectedFiles.length >= MAX_FILES
              }
            />
          </label>

          {attachments.map((attachment) => (
            <div className={styles.fileItem} key={attachment.id}>
              <div>
                <strong>{attachment.originalName}</strong>
                <span>{formatBytes(attachment.size)}</span>
              </div>

              <div className={styles.fileActions}>
                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Download
                </a>
                <button
                  type="button"
                  disabled={deletingId === attachment.id || saving}
                  onClick={() => removeExistingAttachment(attachment)}
                >
                  {deletingId === attachment.id ? "Deleting..." : "Remove"}
                </button>
              </div>
            </div>
          ))}

          {selectedFiles.map((file, index) => (
            <div
              className={styles.fileItem}
              key={`${file.name}-${file.lastModified}-${index}`}
            >
              <div>
                <strong>{file.name}</strong>
                <span>{formatBytes(file.size)} · Waiting to upload</span>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => removeSelectedFile(index)}
              >
                Remove
              </button>
            </div>
          ))}

          {!attachments.length && !selectedFiles.length && (
            <p className={styles.emptyFiles}>No attachments added yet.</p>
          )}
        </section>

        <div className={styles.footer}>
          <span>
            {content.trim()
              ? content.trim().split(/\s+/).length
              : 0}{" "}
            words
          </span>

          <div>
            <button
              type="button"
              disabled={saving}
              onClick={() => save(false)}
            >
              {saving ? "Saving..." : "Save draft"}
            </button>

            <button
              type="button"
              className={styles.publish}
              disabled={saving}
              onClick={() => save(true)}
            >
              {saving ? "Saving..." : "Publish"}
            </button>
          </div>
        </div>

        {error && <p className="error">{error}</p>}
      </section>
    </main>
  );
}