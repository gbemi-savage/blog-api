import { apiRequest } from "./client";

export function getPosts(params = {}) {
  const query = new URLSearchParams(params);
  return apiRequest(`/posts?${query}`);
}

export function getPost(postId) {
  return apiRequest(`/posts/${postId}`);
}

export function getMyPosts(params = {}) {
  const query = new URLSearchParams(params);
  return apiRequest(`/posts/mine?${query}`);
}

export function createPost(post) {
  return apiRequest("/posts", {
    method: "POST",
    body: JSON.stringify(post),
  });
}

export function updatePost(postId, post) {
  return apiRequest(`/posts/${postId}`, {
    method: "PATCH",
    body: JSON.stringify(post),
  });
}

export function publishPost(postId) {
  return apiRequest(`/posts/${postId}/publish`, {
    method: "PATCH",
  });
}

export function unpublishPost(postId) {
  return apiRequest(`/posts/${postId}/unpublish`, {
    method: "PATCH",
  });
}

export function deletePost(postId) {
  return apiRequest(`/posts/${postId}`, {
    method: "DELETE",
  });
}

export function getPostComments(postId) {
  return apiRequest(`/posts/${postId}/comments`);
}

export function createComment(postId, content) {
  return apiRequest(`/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}
