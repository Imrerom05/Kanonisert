import type { Work } from '../types/work'

const API_URL = 'http://localhost:3000/api/favourites'

/** Represents a saved favourite book. */
export interface FavouriteBook {
  id: string
  userId: string
  workId: number
  position: number
}

/** Retrieves the current user's favourite books. */
export async function getFavouriteBooks(): Promise<FavouriteBook[]> {
  const response = await fetch(API_URL, {
    credentials: 'include',
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Could not fetch favourite books.')
  }

  return data.favourites
}

/** Saves or replaces a favourite book in a slot. */
export async function saveFavouriteBook(
  position: number,
  workId: number
): Promise<FavouriteBook> {
  const response = await fetch(`${API_URL}/${position}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ workId }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Could not save favourite book.')
  }

  return data.favourite
}

/** Removes a favourite book from a slot. */
export async function removeFavouriteBook(position: number): Promise<void> {
  const response = await fetch(`${API_URL}/${position}`, {
    method: 'DELETE',
    credentials: 'include',
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Could not remove favourite book.')
  }
}