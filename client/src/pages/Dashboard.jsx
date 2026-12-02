import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deletePost, getMyPosts, publishPost, unpublishPost } from "../api/posts";
import styles from "./Dashboard.module.css";

export default function Dashboard() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  async function loadPosts() {
    setLoading(true);
    try {
      const data = await getMyPosts({ page: "1", limit: "50" });
      setPosts(data.posts || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadPosts(); }, []);

  async function runAction(id, action) {
    setBusyId(id);
    setError("");
    try {
      if (action === "delete") {
        if (!window.confirm("Delete this post permanently?")) return;
        await deletePost(id);
      } else if (action === "publish") {
        await publishPost(id);
      } else {
        await unpublishPost(id);
      }
      await loadPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  const drafts = posts.filter((post) => !post.published).length;

  return (
    <main className="container">
      <div className={styles.heading}>
        <div><p className="eyebrow">YOUR WORKSPACE</p><h1>Dashboard</h1><p>Manage your stories and drafts.</p></div>
        <Link className="primary-link" to="/editor/new">Write a post +</Link>
      </div>
      <div className={styles.stats}>
        <div><strong>{posts.length}</strong><span>Total posts</span></div>
        <div><strong>{drafts}</strong><span>Drafts</span></div>
        <div><strong>{posts.length - drafts}</strong><span>Published</span></div>
      </div>
      {error && <p className="error">{error}</p>}
      {loading ? <p className="page-message">Loading your posts...</p> : posts.length === 0 ? (
        <p className="page-message">You haven't written anything yet. Start your first post.</p>
      ) : (
        <div className={styles.list}>
          {posts.map((post) => (
            <article className={styles.post} key={post.id}>
              <div>
                <span className={post.published ? styles.published : styles.draft}>{post.published ? "Published" : "Draft"}</span>
                <h2>{post.title || "Untitled post"}</h2>
                <p>Updated {new Date(post.updatedAt || post.createdAt).toLocaleDateString()}</p>
              </div>
              <div className={styles.actions}>
                <Link to={`/editor/${post.id}`}>Edit</Link>
                {post.published && <Link to={`/posts/${post.id}`}>View</Link>}
                <button disabled={busyId === post.id} onClick={() => runAction(post.id, post.published ? "unpublish" : "publish")}>
                  {post.published ? "Unpublish" : "Publish"}
                </button>
                <button className={styles.delete} disabled={busyId === post.id} onClick={() => runAction(post.id, "delete")}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
