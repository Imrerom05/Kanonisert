
import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '../api/auth'
import type { Work } from '../types/work'
import { searchWorks, getFullWork } from '../api/works'
import {
    getFavouriteBooks,
    saveFavouriteBook,
    removeFavouriteBook,
} from '../api/favourites'
import {
    getBookLists,
    createBookList,
    deleteBookList,
    addBookToList,
    removeBookFromList,
    reorderListBooks,
    type BookListWithWorks,
} from '../api/bookLists'
import Navigation from '../components/layout/Navigation'

interface ProfileProps {
    user: User
    onLogout: () => void
}

function Profile({ user, onLogout }: ProfileProps) {
    const initial = user.username.charAt(0).toUpperCase()

    // Favourite books
    const [favouriteBooks, setFavouriteBooks] = useState<(Work | null)[]>([
        null, null, null, null,
    ])

    const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Work[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [isSavingFavourite, setIsSavingFavourite] = useState(false)
    const [searchError, setSearchError] = useState('')

    // Custom book lists
    const [bookLists, setBookLists] = useState<BookListWithWorks[]>([])
    const [isLoadingLists, setIsLoadingLists] = useState(true)
    const [listError, setListError] = useState('')

    const [newListTitle, setNewListTitle] = useState('')
    const [newListDescription, setNewListDescription] = useState('')
    const [newListRanked, setNewListRanked] = useState(false)
    const [isCreatingList, setIsCreatingList] = useState(false)

    const [selectedListId, setSelectedListId] = useState<string | null>(null)
    const [listSearchQuery, setListSearchQuery] = useState('')
    const [listSearchResults, setListSearchResults] = useState<Work[]>([])
    const [isSearchingList, setIsSearchingList] = useState(false)
    const [isAddingBook, setIsAddingBook] = useState(false)
    const [listSearchError, setListSearchError] = useState('')

    const [profileError, setProfileError] = useState('')
    const [isSavingFavouriteBook, setIsSavingFavouriteBook] = useState(false)

    // Load favourite books
    useEffect(() => {
        let cancelled = false

        async function loadFavouriteBooks() {
            try {
                const savedFavourites = await getFavouriteBooks()

                const loadedBooks = await Promise.all(
                    savedFavourites.map(async favourite => ({
                        position: favourite.position,
                        book: await getFullWork(favourite.workId),
                    }))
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

    // Load custom lists and their book information
    useEffect(() => {
        let cancelled = false

        async function loadBookLists() {
            try {
                const savedLists = await getBookLists()

                const listsWithWorks = await Promise.all(
                    savedLists.map(async list => ({
                        ...list,
                        books: await Promise.all(
                            list.items.map(async item => ({
                                ...item,
                                work: await getFullWork(item.workId),
                            }))
                        ),
                    }))
                )

                if (!cancelled) {
                    setBookLists(listsWithWorks)
                }
            } catch (error) {
                console.error('Could not load book lists:', error)

                if (!cancelled) {
                    setListError('Could not load your book lists.')
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingLists(false)
                }
            }
        }

        loadBookLists()

        return () => {
            cancelled = true
        }
    }, [])

    // Favourite book functions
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

    async function handleRemoveFavourite(slot: number) {
        setIsSavingFavouriteBook(true)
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
            setIsSavingFavouriteBook(false)
        }
    }

    // Custom list functions
    async function handleCreateList(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!newListTitle.trim()) return

        setIsCreatingList(true)
        setListError('')

        try {
            const list = await createBookList(
                newListTitle,
                newListDescription,
                newListRanked
            )

            setBookLists(current => [
                { ...list, books: [] },
                ...current,
            ])

            setNewListTitle('')
            setNewListDescription('')
            setNewListRanked(false)
        } catch (error) {
            setListError(
                error instanceof Error
                    ? error.message
                    : 'Could not create your list.'
            )
        } finally {
            setIsCreatingList(false)
        }
    }

    async function handleDeleteList(listId: string) {
        if (!window.confirm('Are you sure you want to delete this list?')) {
            return
        }

        setListError('')

        try {
            await deleteBookList(listId)

            setBookLists(current =>
                current.filter(list => list.id !== listId)
            )
        } catch (error) {
            setListError(
                error instanceof Error
                    ? error.message
                    : 'Could not delete the list.'
            )
        }
    }

    function openListBookSearch(listId: string) {
        setSelectedListId(listId)
        setListSearchQuery('')
        setListSearchResults([])
        setListSearchError('')
    }

    async function handleListSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!listSearchQuery.trim()) return

        setIsSearchingList(true)
        setListSearchError('')
        setListSearchResults([])

        try {
            const results = await searchWorks(listSearchQuery, 'works')
            setListSearchResults(results.works)

            if (results.works.length === 0) {
                setListSearchError('No books found. Try another search.')
            }
        } catch {
            setListSearchError('Could not search the library. Please try again.')
        } finally {
            setIsSearchingList(false)
        }
    }

    async function handleAddBookToList(book: Work) {
        if (!selectedListId) return

        setIsAddingBook(true)
        setListSearchError('')

        try {
            const item = await addBookToList(
                selectedListId,
                book.work_id
            )

            setBookLists(current =>
                current.map(list =>
                    list.id === selectedListId
                        ? {
                            ...list,
                            items: [...list.items, item].sort(
                                (a, b) => a.position - b.position
                            ),
                            books: [
                                ...list.books,
                                { ...item, work: book },
                            ].sort((a, b) => a.position - b.position),
                        }
                        : list
                )
            )

            setSelectedListId(null)
        } catch (error) {
            setListSearchError(
                error instanceof Error
                    ? error.message
                    : 'Could not add the book to this list.'
            )
        } finally {
            setIsAddingBook(false)
        }
    }

    async function handleRemoveListBook(listId: string, itemId: string) {
        setListError('')

        try {
            await removeBookFromList(listId, itemId)

            setBookLists(current =>
                current.map(list => {
                    if (list.id !== listId) return list

                    const remainingBooks = list.books
                        .filter(book => book.id !== itemId)
                        .map((book, index) => ({
                            ...book,
                            position: index + 1,
                        }))

                    return {
                        ...list,
                        books: remainingBooks,
                        items: remainingBooks.map(
                            ({ work, ...item }) => item
                        ),
                    }
                })
            )
        } catch (error) {
            setListError(
                error instanceof Error
                    ? error.message
                    : 'Could not remove the book.'
            )
        }
    }

    async function handleMoveBook(
        listId: string,
        itemId: string,
        direction: -1 | 1
    ) {
        const list = bookLists.find(item => item.id === listId)
        if (!list) return

        const currentIndex = list.books.findIndex(
            book => book.id === itemId
        )
        const targetIndex = currentIndex + direction

        if (
            currentIndex < 0 ||
            targetIndex < 0 ||
            targetIndex >= list.books.length
        ) {
            return
        }

        const reorderedBooks = [...list.books]
        const [movedBook] = reorderedBooks.splice(currentIndex, 1)
        reorderedBooks.splice(targetIndex, 0, movedBook)

        const itemIds = reorderedBooks.map(book => book.id)

        // Update the display immediately
        setBookLists(current =>
            current.map(item =>
                item.id === listId
                    ? {
                        ...item,
                        books: reorderedBooks.map((book, index) => ({
                            ...book,
                            position: index + 1,
                        })),
                    }
                    : item
            )
        )

        try {
            const updatedItems = await reorderListBooks(listId, itemIds)

            setBookLists(current =>
                current.map(item =>
                    item.id === listId
                        ? {
                            ...item,
                            items: updatedItems,
                            books: reorderedBooks.map(book => {
                                const updatedItem = updatedItems.find(
                                    updated => updated.id === book.id
                                )

                                return {
                                    ...book,
                                    position: updatedItem?.position ?? book.position,
                                }
                            }),
                        }
                        : item
                )
            )
        } catch (error) {
            setListError(
                error instanceof Error
                    ? error.message
                    : 'Could not reorder the books.'
            )

            // Reload the list from the server after a failed reorder
            try {
                const savedLists = await getBookLists()
                const refreshed = await Promise.all(
                    savedLists.map(async savedList => ({
                        ...savedList,
                        books: await Promise.all(
                            savedList.items.map(async item => ({
                                ...item,
                                work: await getFullWork(item.workId),
                            }))
                        ),
                    }))
                )
                setBookLists(refreshed)
            } catch {
                // Keep the original error message
            }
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
                                            disabled={isSavingFavouriteBook}
                                            onClick={() => handleRemoveFavourite(index)}
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Custom book lists */}
                    <section className="custom-book-lists-section">
                        <div className="profile-section-heading">
                            <h2>My Lists</h2>
                        </div>

                        <form
                            className="create-book-list-form"
                            onSubmit={handleCreateList}
                        >
                            <h3>Create a New List</h3>

                            <input
                                type="text"
                                value={newListTitle}
                                onChange={event => setNewListTitle(event.target.value)}
                                placeholder="List title"
                                maxLength={100}
                                required
                            />

                            <textarea
                                value={newListDescription}
                                onChange={event => setNewListDescription(event.target.value)}
                                placeholder="Description (optional)"
                                maxLength={500}
                                rows={3}
                            />

                            <label className="book-list-ranked-option">
                                <input
                                    type="checkbox"
                                    checked={newListRanked}
                                    onChange={event => setNewListRanked(event.target.checked)}
                                />
                                Rank the books in this list
                            </label>

                            <button type="submit" disabled={isCreatingList}>
                                {isCreatingList ? 'Creating...' : 'Create List'}
                            </button>
                        </form>

                        {listError && (
                            <p className="search-error">{listError}</p>
                        )}

                        {isLoadingLists ? (
                            <p>Loading your lists...</p>
                        ) : bookLists.length === 0 ? (
                            <p className="empty-book-lists">
                                You haven't created any lists yet.
                            </p>
                        ) : (
                            <div className="book-lists-grid">
                                {bookLists.map(list => (
                                    <article className="book-list-card" key={list.id}>
                                        <div className="book-list-header">
                                            <div>
                                                <h3>{list.title}</h3>

                                                {list.description && (
                                                    <p>{list.description}</p>
                                                )}

                                                <small>
                                                    {list.isRanked ? 'Ranked list' : 'Unranked list'}
                                                    {' · '}
                                                    {list.books.length} books
                                                </small>
                                            </div>

                                            <button
                                                type="button"
                                                className="book-list-delete"
                                                onClick={() => handleDeleteList(list.id)}
                                                aria-label={`Delete ${list.title}`}
                                                title="Delete list"
                                            >
                                                ×
                                            </button>
                                        </div>

                                        <div className="book-list-books">
                                            {list.books.map((book, index) => (
                                                <div
                                                    className="book-list-book"
                                                    key={book.id}
                                                >
                                                    {list.isRanked && (
                                                        <span className="book-list-rank">
                                                            {index + 1}
                                                        </span>
                                                    )}

                                                    {book.work.cover_image_url ? (
                                                        <img
                                                            src={book.work.cover_image_url}
                                                            alt={`Cover of ${book.work.title}`}
                                                        />
                                                    ) : (
                                                        <div className="book-list-cover-placeholder">
                                                            ▤
                                                        </div>
                                                    )}

                                                    <span className="book-list-book-title">
                                                        {book.work.title}
                                                    </span>

                                                    <div className="book-list-book-actions">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleMoveBook(list.id, book.id, -1)}
                                                            disabled={index === 0}
                                                            aria-label="Move book up"
                                                            title="Move up"
                                                        >
                                                            ↑
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleMoveBook(list.id, book.id, 1)}
                                                            disabled={index === list.books.length - 1}
                                                            aria-label="Move book down"
                                                            title="Move down"
                                                        >
                                                            ↓
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveListBook(list.id, book.id)}
                                                            aria-label={`Remove ${book.work.title}`}
                                                            title="Remove book"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <button
                                            className="book-list-add-button"
                                            type="button"
                                            onClick={() => openListBookSearch(list.id)}
                                        >
                                            + Add a Book
                                        </button>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </section>

            {/* Favourite book search popup */}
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

            {/* Separate custom-list book search popup */}
            {selectedListId !== null && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => {
                        if (!isAddingBook) setSelectedListId(null)
                    }}
                >
                    <section
                        className="favourite-book-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="list-book-modal-title"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="favourite-book-modal-close"
                            type="button"
                            onClick={() => setSelectedListId(null)}
                            aria-label="Close popup"
                            disabled={isAddingBook}
                        >
                            ×
                        </button>

                        <h2 id="list-book-modal-title">
                            Add a Book to Your List
                        </h2>

                        <form
                            className="favourite-book-search"
                            onSubmit={handleListSearch}
                        >
                            <input
                                type="text"
                                value={listSearchQuery}
                                onChange={event => setListSearchQuery(event.target.value)}
                                placeholder="Search for a book..."
                                autoFocus
                                disabled={isAddingBook}
                            />

                            <button
                                type="submit"
                                disabled={isSearchingList || isAddingBook}
                            >
                                {isSearchingList ? 'Searching...' : 'Search'}
                            </button>
                        </form>

                        {listSearchError && (
                            <p className="search-error">{listSearchError}</p>
                        )}

                        {listSearchResults.length > 0 && (
                            <div className="favourite-book-search-results">
                                {listSearchResults.map(book => (
                                    <button
                                        className="favourite-book-search-result"
                                        key={book.work_id}
                                        type="button"
                                        disabled={isAddingBook}
                                        onClick={() => handleAddBookToList(book)}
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

                        {isAddingBook && <p>Adding book to list...</p>}
                    </section>
                </div>
            )}
        </main>
    )
}

export default Profile
