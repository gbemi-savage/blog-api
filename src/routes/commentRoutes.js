import { Router } from "express";
import { deleteComment } from "../controllers/commentController.js";
import { authenticateToken } from "../middleware/authenticateToken.js";

const router = Router();

router.delete("/:commentId", authenticateToken, deleteComment);

export default router;