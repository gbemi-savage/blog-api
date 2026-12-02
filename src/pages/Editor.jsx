import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createPost,
  updatePost,
  getMyPosts,
  publishPost,
} from "../api/posts";
import styles from "./Editor.module.css";

export default function Editor() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(postId && postId !== "new");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEditing) return;

    async function loadPost() {
      try {
        const data = await getMyPosts({ page: 1, limit: 50 });
        const post = data.posts?.find((item) => item.id === postId);

        if (!post) {
          throw new Error("Post not found in your articles.");
        }

        setTitle(post.title);
        setContent(post.content);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadPost();
  }, [isEditing, postId]);

  async function savePost(shouldPublish = false) {
    setError("");

    if (!title.trim() || !content.trim()) {
      setError("Please enter both a title and article content.");
      return;
    }

    setSaving(true);

    try {
      let savedPost;

      if (isEditing) {
        const data = await updatePost(postId, {
          title: title.trim(),
          content: content.trim(),
        });

        savedPost = data.post;
      } else {
        const data = await createPost({
          title: title.trim(),
          content: content.trim(),
        });

        savedPost = data.post;
      }

      if (shouldPublish && !savedPost.published) {
        await publishPost(savedPost.id);
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className={styles.container}>Loading editor...</main>;
  }

  return (
    <main className={styles.container}>
      <div className={styles.topbar}>
        <Link to="/dashboard">← Back to dashboard</Link>
        <span>{isEditing ? "Edit article" : "New article"}</span>
      </div>

      <section className={styles.editor}>
        <p className={styles.eyebrow}>YOUR NEXT STORY</p>
        <h1>{isEditing ? "Edit your article" : "Write something."}</h1>

        <label htmlFor="title">Article title</label>
        <input
          id="title"
          className={styles.titleInput}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Give your article a title..."
          maxLength={200}
        />

        <label htmlFor="content">Article content</label>
        <textarea
          id="content"
          className={styles.contentInput}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Start writing your article..."
        />

        <div className={styles.wordCount}>
          {content.trim() ? content.trim().split(/\s+/).length : 0} words
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.buttons}>
          <button
            className={styles.saveButton}
            disabled={saving}
            onClick={() => savePost(false)}
          >
            {saving ? "Saving..." : "Save draft"}
          </button>

          <button
            className={styles.publishButton}
            disabled={saving}
            onClick={() => savePost(true)}
          >
            {saving ? "Working..." : "Publish article"}
          </button>
        </div>
      </section>
    </main>
  );
}
