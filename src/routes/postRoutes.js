import { Router } from "express";
import {
  getMyPosts,
  getPost,
  createPost,
  updatePost,
  publishPost,
  unpublishPost,
  deletePost
} from "../controllers/postController.js";
import { getFeed } from "../controllers/feedController.js";
import {
  getPostComments,
  createComment
} from "../controllers/commentController.js";
import { authenticateToken } from "../middleware/authenticateToken.js";

const router = Router();

// Static routes first
router.get("/", getFeed);
router.get("/mine", authenticateToken, getMyPosts);

// Public post routes
router.get("/:postId", getPost);
router.get("/:postId/comments", getPostComments);

// Authenticated post and comment routes
router.post("/", authenticateToken, createPost);
router.post("/:postId/comments", authenticateToken, createComment);
router.patch("/:postId", authenticateToken, updatePost);
router.patch("/:postId/publish", authenticateToken, publishPost);
router.patch("/:postId/unpublish", authenticateToken, unpublishPost);
router.delete("/:postId", authenticateToken, deletePost);

export default router;
