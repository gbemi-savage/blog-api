import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMyPosts,
  publishPost,
  unpublishPost,
  deletePost,
} from "../api/posts";
import styles from "./Dashboard.module.css";

export default function Dashboard() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getMyPosts({ page: 1, limit: 50 });
      setPosts(data.posts ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  async function handlePublish(post) {
    setActionId(post.id);
    setError("");

    try {
      if (post.published) {
        await unpublishPost(post.id);
      } else {
        await publishPost(post.id);
      }

      await loadPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(post) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${post.title}"?`
    );

    if (!confirmed) return;

    setActionId(post.id);
    setError("");

    try {
      await deletePost(post.id);
      await loadPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  }

  const publishedCount = posts.filter((post) => post.published).length;
  const draftCount = posts.length - publishedCount;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>YOUR WORKSPACE</p>
          <h1>My dashboard</h1>
          <p>Manage your articles and drafts.</p>
        </div>

        <Link to="/editor/new" className={styles.createButton}>
          + Write an article
        </Link>
      </header>

      <section className={styles.stats}>
        <div className={styles.stat}>
          <span>Total articles</span>
          <strong>{posts.length}</strong>
        </div>

        <div className={styles.stat}>
          <span>Published</span>
          <strong>{publishedCount}</strong>
        </div>

        <div className={styles.stat}>
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </div>
      </section>

      <section className={styles.postsSection}>
        <h2>Your articles</h2>

        {loading && <p>Loading your articles...</p>}
        {error && <p className={styles.error}>{error}</p>}

        {!loading && !error && posts.length === 0 && (
          <div className={styles.empty}>
            <h3>You haven't written anything yet.</h3>
            <p>Your first article can start here.</p>
            <Link to="/editor/new">Create your first article</Link>
          </div>
        )}

        {!loading && posts.map((post) => (
          <article key={post.id} className={styles.post}>
            <div className={styles.postInfo}>
              <h3>{post.title}</h3>

              <p>
                Updated {new Date(post.updatedAt).toLocaleDateString()}
              </p>

              <span className={post.published ? styles.published : styles.draft}>
                {post.published ? "Published" : "Draft"}
              </span>
            </div>

            <div className={styles.actions}>
              <Link to={`/editor/${post.id}`}>Edit</Link>

              {post.published && (
                <Link to={`/posts/${post.id}`}>View</Link>
              )}

              <button
                disabled={actionId === post.id}
                onClick={() => handlePublish(post)}
              >
                {actionId === post.id
                  ? "Working..."
                  : post.published
                    ? "Unpublish"
                    : "Publish"}
              </button>

              <button
                className={styles.deleteButton}
                disabled={actionId === post.id}
                onClick={() => handleDelete(post)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
