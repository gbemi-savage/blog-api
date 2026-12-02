import { apiRequest } from "./client";

export const getPosts = (params = {}) => {
  const query = new URLSearchParams(params);
  return apiRequest(`/posts?${query}`);
};

export const getPost = (id) => apiRequest(`/posts/${id}`);

export const getPostComments = (id) =>
  apiRequest(`/posts/${id}/comments`);

export const getMyPosts = (params = {}) => {
  const query = new URLSearchParams(params);
  return apiRequest(`/posts/mine?${query}`);
};

export const createPost = (details) =>
  apiRequest("/posts", {
    method: "POST",
    body: JSON.stringify(details)
  });

export const updatePost = (id, details) =>
  apiRequest(`/posts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(details)
  });

export const publishPost = (id) =>
  apiRequest(`/posts/${id}/publish`, {
    method: "PATCH"
  });

export const unpublishPost = (id) =>
  apiRequest(`/posts/${id}/unpublish`, {
    method: "PATCH"
  });

export const deletePost = (id) =>
  apiRequest(`/posts/${id}`, {
    method: "DELETE"
  });

export const createComment = (id, content) =>
  apiRequest(`/posts/${id}/comments`, {
    method: "POST",
    body: JSON.stringify({ content })
  });

// Attachments

export const getPostAttachments = (postId) =>
  apiRequest(`/attachments/post/${postId}`);

export const uploadAttachments = (postId, files) => {
  const formData = new FormData();

  for (const file of files) {
    formData.append("files", file);
  }

  return apiRequest(`/attachments/${postId}`, {
    method: "POST",
    body: formData
  });
};

export const deleteAttachment = (attachmentId) =>
  apiRequest(`/attachments/${attachmentId}`, {
    method: "DELETE"
  });

export const getAttachmentUrl = (attachmentId) =>
  apiRequest(`/attachments/${attachmentId}/url`);