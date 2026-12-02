import { Router } from "express";
import {
  uploadAttachments,
  getPostAttachments,
  getAttachmentUrl,
  deleteAttachment
} from "../controllers/attachmentController.js";
import { authenticateToken } from "../middleware/authenticateToken.js";
import { optionalAuthenticateToken } from "../middleware/optionalAuthenticateToken.js";
import { uploadFiles } from "../middleware/uploadMiddleware.js";

const router = Router();

router.post("/:postId", authenticateToken, uploadFiles, uploadAttachments);
router.get("/post/:postId", optionalAuthenticateToken, getPostAttachments);
router.get("/:attachmentId/url", optionalAuthenticateToken, getAttachmentUrl);
router.delete("/:attachmentId", authenticateToken, deleteAttachment);

export default router;