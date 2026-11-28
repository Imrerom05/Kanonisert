
import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '../api/auth'
import type { Work } from '../types/work'
import { searchWorks, getFullWork } from '../api/works'
import {
    getFavouriteBooks,
    saveFavouriteBook,
    removeFavouriteBook,
} from '../api/favourites'
import Navigation from '../components/layout/Navigation'

interface ProfileProps {
    user: User
    onLogout: () => void
}

function Profile({ user, onLogout }: ProfileProps) {
    const initial = user.username.charAt(0).toUpperCase()

    const [favouriteBooks, setFavouriteBooks] = useState<(Work | null)[]>([
        null, null, null, null,
    ])

    const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Work[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [isSavingFavourite, setIsSavingFavourite] = useState(false)
    const [removingSlot, setRemovingSlot] = useState<number | null>(null)
    const [searchError, setSearchError] = useState('')
    const [profileError, setProfileError] = useState('')

    useEffect(() => {
        let cancelled = false

        async function loadFavouriteBooks() {
            try {
                const savedFavourites = await getFavouriteBooks()

                const loadedBooks = await Promise.all(
                    savedFavourites.map(async favourite => {
                        const work = await getFullWork(favourite.workId)
                        return {
                            position: favourite.position,
                            book: work,
                        }
                    })
                )

                if (cancelled) return

                const books: (Work | null)[] = [null, null, null, null]

                loadedBooks.forEach(({ position, book }) => {
                    books[position - 1] = book
                })

                setFavouriteBooks(books)
            } catch (error) {
                if (!cancelled) {
                    console.error('Could not load favourite books:', error)
                    setProfileError('Could not load your favourite books.')
                }
            }
        }

        loadFavouriteBooks()

        return () => {
            cancelled = true
        }
    }, [])

    function openBookSearch(slot: number) {
        setSelectedSlot(slot)
        setSearchQuery('')
        setSearchResults([])
        setSearchError('')
    }

    async function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!searchQuery.trim()) return

        setIsSearching(true)
        setSearchError('')
        setSearchResults([])

        try {
            const results = await searchWorks(searchQuery, 'works')
            setSearchResults(results.works)

            if (results.works.length === 0) {
                setSearchError('No books found. Try another search.')
            }
        } catch {
            setSearchError('Could not search the library. Please try again.')
        } finally {
            setIsSearching(false)
        }
    }

    async function selectFavouriteBook(book: Work) {
        if (selectedSlot === null) return

        setIsSavingFavourite(true)
        setSearchError('')

        try {
            await saveFavouriteBook(selectedSlot + 1, book.work_id)

            setFavouriteBooks(currentBooks =>
                currentBooks.map((currentBook, index) =>
                    index === selectedSlot ? book : currentBook
                )
            )

            setSelectedSlot(null)
        } catch (error) {
            setSearchError(
                error instanceof Error
                    ? error.message
                    : 'Could not save favourite book.'
            )
        } finally {
            setIsSavingFavourite(false)
        }
    }

    /** Removes a favourite book directly from its profile slot. */
    async function handleRemoveFavourite(slot: number) {
        setIsSavingFavourite(true)
        setProfileError('')

        try {
            await removeFavouriteBook(slot + 1)

            setFavouriteBooks(currentBooks =>
                currentBooks.map((book, index) =>
                    index === slot ? null : book
                )
            )
        } catch (error) {
            setProfileError(
                error instanceof Error
                    ? error.message
                    : 'Could not remove favourite book.'
            )
        } finally {
            setIsSavingFavourite(false)
        }
    }

    return (
        <main className="dashboard">
            <Navigation onLogout={onLogout} />

            <section className="dashboard-content">
                <div className="profile-overview">
                    <section className="profile-header">
                        <div className="profile-avatar">
                            {initial}
                        </div>

                        <div className="profile-identity">
                            <h1>{user.username}</h1>
                        </div>
                    </section>

                    <section className="favourite-books-section">
                        <div className="profile-section-heading">
                            <h2>Favourite Books</h2>
                        </div>

                        {profileError && (
                            <p className="search-error">{profileError}</p>
                        )}

                        <div className="favourite-books-grid">
                            {favouriteBooks.map((book, index) => (
                                <div className="favourite-book-card" key={index}>
                                    <button
                                        className="favourite-book-slot"
                                        type="button"
                                        onClick={() => openBookSearch(index)}
                                        aria-label={`Choose favourite book ${index + 1}`}
                                    >
                                        {book ? (
                                            book.cover_image_url ? (
                                                <img
                                                    className="favourite-book-cover"
                                                    src={book.cover_image_url}
                                                    alt={`Cover of ${book.title}`}
                                                />
                                            ) : (
                                                <div className="favourite-book-placeholder">
                                                    <span>▤</span>
                                                    <small>{book.title}</small>
                                                </div>
                                            )
                                        ) : (
                                            <div className="favourite-book-placeholder">
                                                <span>+</span>
                                                <small>Add a book</small>
                                            </div>
                                        )}
                                    </button>

                                    {book && (
                                        <button
                                            className="favourite-book-remove"
                                            type="button"
                                            aria-label={`Remove ${book.title} from favourites`}
                                            title="Remove favourite"
                                            disabled={isSavingFavourite}
                                            onClick={() => handleRemoveFavourite(index)}
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </section>

            {selectedSlot !== null && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => {
                        if (!isSavingFavourite) setSelectedSlot(null)
                    }}
                >
                    <section
                        className="favourite-book-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="favourite-book-modal-title"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="favourite-book-modal-close"
                            type="button"
                            onClick={() => setSelectedSlot(null)}
                            aria-label="Close popup"
                            disabled={isSavingFavourite}
                        >
                            ×
                        </button>

                        <h2 id="favourite-book-modal-title">
                            Choose a Favourite Book
                        </h2>

                        <form
                            className="favourite-book-search"
                            onSubmit={handleSearch}
                        >
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={event => setSearchQuery(event.target.value)}
                                placeholder="Search for a book..."
                                autoFocus
                                disabled={isSavingFavourite}
                            />

                            <button
                                type="submit"
                                disabled={isSearching || isSavingFavourite}
                            >
                                {isSearching ? 'Searching...' : 'Search'}
                            </button>
                        </form>

                        {searchError && (
                            <p className="search-error">{searchError}</p>
                        )}

                        {searchResults.length > 0 && (
                            <div className="favourite-book-search-results">
                                {searchResults.map(book => (
                                    <button
                                        className="favourite-book-search-result"
                                        key={book.work_id}
                                        type="button"
                                        disabled={isSavingFavourite}
                                        onClick={() => selectFavouriteBook(book)}
                                    >
                                        {book.cover_image_url ? (
                                            <img src={book.cover_image_url} alt="" />
                                        ) : (
                                            <div className="favourite-book-result-placeholder">
                                                ▤
                                            </div>
                                        )}

                                        <span>{book.title}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {isSavingFavourite && (
                            <p>Saving favourite book...</p>
                        )}
                    </section>
                </div>
            )}
        </main>
    )
}

export default Profile
