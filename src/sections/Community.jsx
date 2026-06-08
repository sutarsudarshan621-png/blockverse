import React, { useState, useEffect } from "react";
import "../index.css";

// === POST CARD COMPONENT ===
const PostCard = ({ post, onClick }) => {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <div
      className="post-card"
      onClick={() => onClick(post)}
      onMouseEnter={(e) => e.currentTarget.classList.add("hovered")}
      onMouseLeave={(e) => e.currentTarget.classList.remove("hovered")}
    >
      <div className="image-container">
        {!imageLoaded && (
          <div className="image-placeholder">
            <div className="loading-spinner" />
          </div>
        )}
        <img
          src={post.imageUrl}
          alt={post.modelName}
          onLoad={() => setImageLoaded(true)}
          className={`post-image ${imageLoaded ? "loaded" : ""}`}
        />
        <div className="price-badge">{post.price}</div>
      </div>

      <div className="card-content">
        <h3 className="model-name">{post.modelName}</h3>
        <div className="creator-info">
          <img
            src={post.creator.avatar}
            alt={post.creator.username}
            className="creator-avatar"
          />
          <span className="creator-name">{post.creator.username}</span>
        </div>
        <div className="creator-contact">{post.creator.contact}</div>
        <div className="card-stats">
          <span
            className="like-btn"
            onClick={async (e) => {
              e.stopPropagation();
              try {
                const res = await fetch(
                  `http://localhost:5000/api/model/${post.id}/like`,
                  {
                    method: "POST",
                    credentials: "include",
                  }
                );
                if (!res.ok) throw new Error("Already liked or failed");
                alert("❤️ Liked!");
              } catch (err) {
                console.error(err);
                alert(err.message);
              }
            }}
          >
            ❤️ {post.likes}
          </span>

          <span
            className="comment-btn"
            onClick={(e) => {
              e.stopPropagation();
              const text = prompt("Write your comment:");
              if (!text) return;
              fetch(`http://localhost:5000/api/model/${post.id}/comment`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ comment: text }),
              })
                .then((res) => res.json())
                .then((data) => {
                  if (data.success) alert("💬 Comment added!");
                })
                .catch(console.error);
            }}
          >
            💬 Comment
          </span>
        </div>
      </div>
<button
        className=" apperbtn1 absolute h-20px bottom-5 left-10 px-3 py-1 rounded bg-yellow-400 font-bold text-black"
        onClick={() => window.history.back()}
      >
        ⬅ BACK
      </button>

    </div>
  );
};

// === DETAIL MODAL COMPONENT ===
const DetailModal = ({ post, onClose }) => {
  if (!post) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          ×
        </button>
        <div className="modal-body">
          <div className="modal-image">
            <img src={post.imageUrl} alt={post.modelName} />
          </div>
          <div className="modal-info">
            <h2>{post.modelName}</h2>
            <div className="modal-price">{post.price}</div>

            <div className="modal-creator">
              <img src={post.creator.avatar} alt={post.creator.username} />
              <div>
                <div>{post.creator.username}</div>
                <div>{post.creator.contact}</div>
              </div>
            </div>

            <div className="modal-description">
              <h3>Description</h3>
              <p>{post.description}</p>
            </div>

            <div className="modal-tags">
              <h3>Tags</h3>
              <div>
                {post.tags.map((tag, i) => (
                  <span key={i}>{tag}</span>
                ))}
              </div>
            </div>

            <div className="modal-stats">
              <div>
                <div>{post.likes}</div>
                <div>Likes</div>
              </div>
              <div>
                <div>{post.views}</div>
                <div>Views</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// === MAIN COMMUNITY PAGE COMPONENT ===
const CommunityPage = () => {
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCommunity = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/community");
        if (!res.ok) throw new Error("API failed");

        const data = await res.json();
        setPosts(Array.isArray(data) ? data : []);
        setLoading(false);
      } catch (err) {
        console.error("Community fetch failed:", err);
        setLoading(false);
      }
    };

    fetchCommunity();
  }, []);

  return (
    <div className="community-page">
      <header className="header">
        <div className="header-content">
          <h1>BrickVerse Community</h1>
          <div className="model-count">{posts.length} Models</div>
        </div>
      </header>

      <main className="main-content">
        {loading ? (
          <div className="loading-area">
            <div className="loading-spinner" />
            Loading amazing builds...
          </div>
        ) : posts.length === 0 ? (
          <div className="no-results">🔍 No models found</div>
        ) : (
          <div className="masonry-grid">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} onClick={setSelectedPost} />
            ))}
          </div>
        )}
      </main>

      {selectedPost && (
        <DetailModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
        />
      )}
    </div>
  );
};

export default CommunityPage;
