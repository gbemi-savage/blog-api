import prisma from "../lib/prisma.js";

export async function getPostComments(req, res) {
  const post = await prisma.post.findFirst({
    where: {
      id: req.params.postId,
      published: true
    },
    select: { id: true }
  });

  if (!post) {
    return res.status(404).json({
      status: "error",
      message: "Post not found."
    });
  }

  const comments = await prisma.comment.findMany({
    where: { postId: post.id },
    orderBy: { createdAt: "asc" },
    include: {
      author: {
        select: { id: true, username: true }
      }
    }
  });

  res.status(200).json({
    status: "success",
    total: comments.length,
    comments
  });
}

export async function createComment(req, res) {
  const { content } = req.body;

  if (typeof content !== "string" || !content.trim()) {
    return res.status(400).json({
      status: "error",
      message: "Comment content is required."
    });
  }

  if (content.trim().length > 5000) {
    return res.status(400).json({
      status: "error",
      message: "Comment cannot exceed 5000 characters."
    });
  }

  const post = await prisma.post.findFirst({
    where: {
      id: req.params.postId,
      published: true
    },
    select: { id: true }
  });

  if (!post) {
    return res.status(404).json({
      status: "error",
      message: "Post not found."
    });
  }

  const comment = await prisma.comment.create({
    data: {
      content: content.trim(),
      postId: post.id,
      authorId: req.user.id
    },
    include: {
      author: {
        select: { id: true, username: true }
      }
    }
  });

  res.status(201).json({
    status: "success",
    message: "Comment created.",
    comment
  });
}

export async function deleteComment(req, res) {
  const comment = await prisma.comment.findUnique({
    where: { id: req.params.commentId }
  });

  if (!comment) {
    return res.status(404).json({
      status: "error",
      message: "Comment not found."
    });
  }

  const isOwner = comment.authorId === req.user.id;
  const isAdmin = req.user.role === "ADMIN";

  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      status: "error",
      message: "You cannot delete this comment."
    });
  }

  await prisma.comment.delete({
    where: { id: comment.id }
  });

  res.status(200).json({
    status: "success",
    message: "Comment deleted."
  });
}