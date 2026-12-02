import prisma from "../lib/prisma.js";
import { supabase, storageBucket } from "../lib/supabase.js";

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10));

  return { page, limit, skip: (page - 1) * limit };
}

function postDetails() {
  return {
    author: {
      select: { id: true, username: true }
    },
    _count: {
      select: { comments: true }
    }
  };
}

async function findPostOr404(id, res) {
  const post = await prisma.post.findUnique({ where: { id } });

  if (!post) {
    res.status(404).json({
      status: "error",
      message: "Post not found."
    });
    return null;
  }

  return post;
}

function canManage(post, user) {
  return post.authorId === user.id || user.role === "ADMIN";
}

// Public chronological feed: published posts, newest first.
export async function getFeed(req, res) {
  const { page, limit, skip } = pagination(req.query);

  const where = { published: true };

  const [posts, totalItems] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: [
        { publishedAt: "desc" },
        { createdAt: "desc" }
      ],
      skip,
      take: limit,
      include: postDetails()
    }),
    prisma.post.count({ where })
  ]);

  res.status(200).json({
    status: "success",
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit)
    },
    posts
  });
}

// Authenticated author's posts, including unpublished drafts.
export async function getMyPosts(req, res) {
  const { page, limit, skip } = pagination(req.query);
  const where = { authorId: req.user.id };

  const [posts, totalItems] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
      include: postDetails()
    }),
    prisma.post.count({ where })
  ]);

  res.status(200).json({
    status: "success",
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit)
    },
    posts
  });
}

// Public access is limited to published posts.
export async function getPost(req, res) {
  const post = await prisma.post.findFirst({
    where: {
      id: req.params.postId,
      published: true
    },
    include: postDetails()
  });

  if (!post) {
    return res.status(404).json({
      status: "error",
      message: "Post not found."
    });
  }

  res.status(200).json({ status: "success", post });
}

export async function createPost(req, res) {
  const { title, content } = req.body;

  if (
    typeof title !== "string" ||
    typeof content !== "string" ||
    !title.trim() ||
    !content.trim()
  ) {
    return res.status(400).json({
      status: "error",
      message: "A title and content are required."
    });
  }

  if (title.trim().length > 200) {
    return res.status(400).json({
      status: "error",
      message: "Title cannot exceed 200 characters."
    });
  }

  const post = await prisma.post.create({
    data: {
      title: title.trim(),
      content: content.trim(),
      authorId: req.user.id
    },
    include: postDetails()
  });

  res.status(201).json({
    status: "success",
    message: "Draft created.",
    post
  });
}

export async function updatePost(req, res) {
  const post = await findPostOr404(req.params.postId, res);
  if (!post) return;

  if (!canManage(post, req.user)) {
    return res.status(403).json({
      status: "error",
      message: "You cannot edit this post."
    });
  }

  const { title, content } = req.body;
  const data = {};

  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim() || title.trim().length > 200) {
      return res.status(400).json({
        status: "error",
        message: "Title must contain 1Ã¢â‚¬â€œ200 characters."
      });
    }
    data.title = title.trim();
  }

  if (content !== undefined) {
    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        status: "error",
        message: "Content cannot be empty."
      });
    }
    data.content = content.trim();
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({
      status: "error",
      message: "Provide a title or content to update."
    });
  }

  const updatedPost = await prisma.post.update({
    where: { id: post.id },
    data,
    include: postDetails()
  });

  res.status(200).json({
    status: "success",
    message: "Post updated.",
    post: updatedPost
  });
}

export async function publishPost(req, res) {
  const post = await findPostOr404(req.params.postId, res);
  if (!post) return;

  if (!canManage(post, req.user)) {
    return res.status(403).json({
      status: "error",
      message: "You cannot publish this post."
    });
  }

  const updatedPost = await prisma.post.update({
    where: { id: post.id },
    data: {
      published: true,
      publishedAt: post.publishedAt || new Date()
    },
    include: postDetails()
  });

  res.status(200).json({
    status: "success",
    message: "Post published.",
    post: updatedPost
  });
}

export async function unpublishPost(req, res) {
  const post = await findPostOr404(req.params.postId, res);
  if (!post) return;

  if (!canManage(post, req.user)) {
    return res.status(403).json({
      status: "error",
      message: "You cannot unpublish this post."
    });
  }

  const updatedPost = await prisma.post.update({
    where: { id: post.id },
    data: {
      published: false,
      publishedAt: null
    },
    include: postDetails()
  });

  res.status(200).json({
    status: "success",
    message: "Post moved to drafts.",
    post: updatedPost
  });
}

export async function deletePost(req, res) {
  const post = await findPostOr404(req.params.postId, res);
  if (!post) return;

  if (!canManage(post, req.user)) {
    return res.status(403).json({
      status: "error",
      message: "You cannot delete this post."
    });
  }

  const attachments = await prisma.postAttachment.findMany({
    where: { postId: post.id },
    select: { storagePath: true }
  });

  const storagePaths = attachments.map((item) => item.storagePath);

  // Remove stored files before deleting database metadata.
  if (storagePaths.length) {
    const { error } = await supabase.storage
      .from(storageBucket)
      .remove(storagePaths);

    if (error) {
      throw error;
    }
  }

  await prisma.post.delete({ where: { id: post.id } });

  res.status(200).json({
    status: "success",
    message: "Post deleted."
  });
}