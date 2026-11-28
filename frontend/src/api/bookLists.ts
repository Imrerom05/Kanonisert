import type { Work } from "../types/work";

const API_URL = "http://localhost:3000/api/book-lists";

export interface BookListItem {
  id: string;
  listId: string;
  workId: number;
  position: number;
  createdAt: string;
}

export interface BookList {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  isRanked: boolean;
  createdAt: string;
  updatedAt: string;
  items: BookListItem[];
}

export interface BookListWithWorks extends BookList {
  books: (BookListItem & { work: Work })[];
}

// Fetch all of the logged-in user's lists
export async function getBookLists(): Promise<BookList[]> {
  const response = await fetch(API_URL, {
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not fetch book lists.");
  }

  return data.lists;
}

// Create a list
export async function createBookList(
  title: string,
  description: string,
  isRanked: boolean
): Promise<BookList> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ title, description, isRanked }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not create book list.");
  }

  return data.list;
}

// Update a list
export async function updateBookList(
  listId: string,
  updates: {
    title?: string;
    description?: string | null;
    isRanked?: boolean;
  }
): Promise<BookList> {
  const response = await fetch(`${API_URL}/${listId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(updates),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not update book list.");
  }

  return data.list;
}

// Delete a list
export async function deleteBookList(listId: string): Promise<void> {
  const response = await fetch(`${API_URL}/${listId}`, {
    method: "DELETE",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not delete book list.");
  }
}

// Add a book to a list
export async function addBookToList(
  listId: string,
  workId: number
): Promise<BookListItem> {
  const response = await fetch(`${API_URL}/${listId}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ workId }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not add book to list.");
  }

  return data.item;
}

// Remove a book from a list
export async function removeBookFromList(
  listId: string,
  itemId: string
): Promise<void> {
  const response = await fetch(`${API_URL}/${listId}/items/${itemId}`, {
    method: "DELETE",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not remove book from list.");
  }
}

// Reorder books
export async function reorderListBooks(
  listId: string,
  itemIds: string[]
): Promise<BookListItem[]> {
  const response = await fetch(`${API_URL}/${listId}/reorder`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ itemIds }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not reorder books.");
  }

  return data.items;
}