import { useEffect, useState } from "react";
import { getPosts } from "../api/posts";
import PostCard from "../components/PostCard";
import Pagination from "../components/Pagination";
import styles from "./Home.module.css";

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    getPosts({ page: String(page), limit: "10", sort, q: search })
      .then((data) => {
        if (!active) return;
        setPosts(data.posts || []);
        setPagination(data.pagination || null);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, [page, sort, search]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <main className="container">
      <section className={styles.hero}>
        <p className={styles.eyebrow}>IDEAS, STORIES & PERSPECTIVES</p>
        <h1>A place for ideas<br />worth sharing.</h1>
        <p>Read what others are thinking. Share what you've been learning.</p>
      </section>

      <section className={styles.feedHeader}>
        <div>
          <h2>Latest stories</h2>
          <p>Discover articles from the community.</p>
        </div>
        <form onSubmit={handleSearch} className={styles.controls}>
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search articles..." />
          <button type="submit">Search</button>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
            <option value="latest">Latest</option>
            <option value="oldest">Oldest</option>
            <option value="mostCommented">Most commented</option>
          </select>
        </form>
      </section>

      {loading && <p className="page-message">Loading articles...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && posts.length === 0 && <p className="page-message">No articles found. Try another search.</p>}
      <div className={styles.posts}>
        {posts.map((post) => <PostCard key={post.id} post={post} />)}
      </div>
      <Pagination pagination={pagination} onPageChange={setPage} />
    </main>
  );
}
