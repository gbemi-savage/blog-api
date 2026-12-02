import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileTypeFromBuffer } from "file-type";
import prisma from "../lib/prisma.js";
import { supabase, storageBucket as STORAGE_BUCKET } from "../lib/supabase.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const allowedTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "text/plain": "txt"
};

function canManage(post, user) {
  return Boolean(user) &&
    (post.authorId === user.id || user.role === "ADMIN");
}

async function getPost(postId) {
  return prisma.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      authorId: true,
      published: true
    }
  });
}

function canReadPost(post, user) {
  return Boolean(post) &&
    (post.published || canManage(post, user));
}

function safeOriginalName(name) {
  return path.basename(name)
    .replace(/[^\w.\- ]/g, "_")
    .slice(0, 180);
}

async function identifyFile(file) {
  const detected = await fileTypeFromBuffer(file.buffer);

  if (detected && allowedTypes[detected.mime]) {
    return {
      mimeType: detected.mime,
      extension: allowedTypes[detected.mime]
    };
  }

  // Plain text has no reliable binary signature.
  if (
    file.mimetype === "text/plain" &&
    path.extname(file.originalname).toLowerCase() === ".txt" &&
    !file.buffer.includes(0)
  ) {
    return {
      mimeType: "text/plain",
      extension: "txt"
    };
  }

  return null;
}

async function createDownloadUrl(storagePath, originalName) {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 300, {
      download: originalName
    });

  if (error) throw error;

  return data.signedUrl;
}

export async function uploadAttachments(req, res, next) {
  const uploadedPaths = [];

  try {
    const post = await getPost(req.params.postId);

    if (!post) {
      return res.status(404).json({
        status: "error",
        message: "Post not found."
      });
    }

    if (!canManage(post, req.user)) {
      return res.status(403).json({
        status: "error",
        message: "You cannot add attachments to this post."
      });
    }

    if (!req.files?.length) {
      return res.status(400).json({
        status: "error",
        message: "Select at least one file."
      });
    }

    // Validate every file before uploading any of them.
    const validatedFiles = [];

    for (const file of req.files) {
      if (file.size > MAX_FILE_SIZE) {
        return res.status(400).json({
          status: "error",
          message: "Each file must be 10 MB or smaller."
        });
      }

      const identified = await identifyFile(file);

      if (!identified) {
        return res.status(400).json({
          status: "error",
          message: `${file.originalname} is not an allowed file type.`
        });
      }

      validatedFiles.push({
        file,
        ...identified
      });
    }

    // Upload all validated files to private Supabase Storage.
    const attachmentRows = [];

    for (const item of validatedFiles) {
      const storagePath =
        `posts/${post.id}/${randomUUID()}.${item.extension}`;

      const { error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, item.file.buffer, {
          contentType: item.mimeType,
          upsert: false
        });

      if (storageError) throw storageError;

      uploadedPaths.push(storagePath);

      attachmentRows.push({
        postId: post.id,
        originalName: safeOriginalName(item.file.originalname),
        storagePath,
        mimeType: item.mimeType,
        size: item.file.size
      });
    }

    // Save all metadata in one transaction.
    const attachments = await prisma.$transaction(
      attachmentRows.map((data) =>
        prisma.postAttachment.create({ data })
      )
    );

    res.status(201).json({
      status: "success",
      message: "Files uploaded successfully.",
      attachments
    });
  } catch (error) {
    // If anything fails, remove uploaded objects.
    if (uploadedPaths.length) {
      const { error: cleanupError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove(uploadedPaths);

      if (cleanupError) {
        console.error("Attachment cleanup failed:", cleanupError.message);
      }
    }

    next(error);
  }
}

export async function getPostAttachments(req, res, next) {
  try {
    const post = await getPost(req.params.postId);

    if (!canReadPost(post, req.user)) {
      return res.status(404).json({
        status: "error",
        message: "Post or attachments not found."
      });
    }

    const attachments = await prisma.postAttachment.findMany({
      where: { postId: post.id },
      orderBy: { createdAt: "asc" }
    });

    const results = await Promise.all(
      attachments.map(async (attachment) => ({
        ...attachment,
        url: await createDownloadUrl(attachment.storagePath, attachment.originalName)
      }))
    );

    res.json({
      status: "success",
      attachments: results
    });
  } catch (error) {
    next(error);
  }
}

export async function getAttachmentUrl(req, res, next) {
  try {
    const attachment = await prisma.postAttachment.findUnique({
      where: { id: req.params.attachmentId },
      include: {
        post: {
          select: {
            id: true,
            authorId: true,
            published: true
          }
        }
      }
    });

    if (!attachment || !canReadPost(attachment.post, req.user)) {
      return res.status(404).json({
        status: "error",
        message: "Attachment not found."
      });
    }

    const url = await createDownloadUrl(attachment.storagePath, attachment.originalName);

    res.json({
      status: "success",
      url
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAttachment(req, res, next) {
  try {
    const attachment = await prisma.postAttachment.findUnique({
      where: { id: req.params.attachmentId },
      include: {
        post: {
          select: {
            id: true,
            authorId: true
          }
        }
      }
    });

    if (!attachment) {
      return res.status(404).json({
        status: "error",
        message: "Attachment not found."
      });
    }

    if (!canManage(attachment.post, req.user)) {
      return res.status(403).json({
        status: "error",
        message: "You cannot delete this attachment."
      });
    }

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([attachment.storagePath]);

    if (error) throw error;

    await prisma.postAttachment.delete({
      where: { id: attachment.id }
    });

    res.json({
      status: "success",
      message: "Attachment deleted."
    });
  } catch (error) {
    next(error);
  }
}