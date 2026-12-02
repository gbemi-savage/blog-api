import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  createComment,
  getPost,
  getPostComments,
  getPostAttachments
} from "../api/posts";
import { useAuth } from "../context/AuthContext";
import styles from "./Article.module.css";

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Article() {
  const { postId } = useParams();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadComments() {
    const data = await getPostComments(postId);
    setComments(data.comments || []);
  }

  useEffect(() => {
    let active = true;

    async function loadArticle() {
      try {
        const postData = await getPost(postId);

        if (!active) return;

        setPost(postData.post || postData);

        const [commentResult, attachmentResult] = await Promise.allSettled([
          getPostComments(postId),
          getPostAttachments(postId)
        ]);

        if (!active) return;

        if (commentResult.status === "fulfilled") {
          setComments(commentResult.value.comments || []);
        } else {
          setError(commentResult.reason.message);
        }

        if (attachmentResult.status === "fulfilled") {
          setAttachments(attachmentResult.value.attachments || []);
        } else {
          setError((current) =>
            current || attachmentResult.reason.message
          );
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadArticle();

    return () => {
      active = false;
    };
  }, [postId]);

  async function submitComment(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await createComment(postId, comment);
      setComment("");
      await loadComments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p className="page-message">Loading article...</p>;
  }

  if (error && !post) {
    return (
      <main className="container">
        <p className="error">{error}</p>
        <Link to="/">Back to feed</Link>
      </main>
    );
  }

  if (!post) return null;

  return (
    <main className="container">
      <article className={styles.article}>
        <Link to="/" className={styles.back}>
          ← Back to stories
        </Link>

        <p className="eyebrow">ARTICLE</p>
        <h1>{post.title}</h1>

        <p className={styles.byline}>
          By {post.author?.username || "Unknown author"} ·{" "}
          {new Date(
            post.publishedAt || post.createdAt
          ).toLocaleDateString()}
        </p>

        <div className={styles.content}>{post.content}</div>

        {attachments.length > 0 && (
          <section className={styles.attachments}>
            <h2>Attached files ({attachments.length})</h2>

            {attachments.map((attachment) => (
              <div className={styles.attachment} key={attachment.id}>
                <div>
                  <strong>{attachment.originalName}</strong>
                  <span>
                    {attachment.mimeType} · {formatBytes(attachment.size)}
                  </span>
                </div>

                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noreferrer"
                  download={attachment.originalName}
                >
                  Download
                </a>
              </div>
            ))}
          </section>
        )}
      </article>

      <section className={styles.comments}>
        <h2>Discussion ({comments.length})</h2>

        {user ? (
          <form onSubmit={submitComment}>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Add to the discussion..."
              rows="3"
              required
            />
            <button disabled={!comment.trim() || submitting}>
              {submitting ? "Posting..." : "Post comment"}
            </button>
          </form>
        ) : (
          <p>
            <Link to="/login">Log in</Link> to join the discussion.
          </p>
        )}

        {error && <p className="error">{error}</p>}

        {comments.map((item) => (
          <div className={styles.comment} key={item.id}>
            <strong>{item.author?.username || "User"}</strong>
            <p>{item.content}</p>
            <time>{new Date(item.createdAt).toLocaleString()}</time>
          </div>
        ))}
      </section>
    </main>
  );
}