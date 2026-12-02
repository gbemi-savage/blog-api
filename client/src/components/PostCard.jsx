import { Link } from "react-router-dom";
import styles from "./PostCard.module.css";

export default function PostCard({ post }) {
  const date = post.publishedAt || post.createdAt;

  return (
    <article className={styles.card}>
      <div className={styles.meta}>
        <span>By {post.author?.username || "Unknown author"}</span>
        {date && <time>{new Date(date).toLocaleDateString()}</time>}
      </div>
      <h2><Link to={`/posts/${post.id}`}>{post.title}</Link></h2>
      <p>{(post.content || "").slice(0, 220)}{post.content?.length > 220 ? "..." : ""}</p>
      <div className={styles.bottom}>
        <span>{post._count?.comments ?? 0} comments</span>
        <Link to={`/posts/${post.id}`}>Read article →</Link>
      </div>
    </article>
  );
}
