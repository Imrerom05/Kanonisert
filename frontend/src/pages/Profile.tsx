
import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '../api/auth'
import type { Work } from '../types/work'
import { searchWorks, getWork, getFullWork } from '../api/works'
import {
    getFavouriteBooks,
    saveFavouriteBook,
    removeFavouriteBook,
} from '../api/favourites'
import {
    getBookLists,
    createBookList,
    updateBookList,
    deleteBookList,
    addBookToList,
    removeBookFromList,
    reorderListBooks,
    type BookListWithWorks,
} from '../api/bookLists'
import { useBookSearch } from '../hooks/useBookSearch'
import InformationModal from '../components/popup/InformationModal'
import Navigation from '../components/layout/Navigation'


interface ProfileProps {
    user: User
    onLogout: () => void
}

function Profile({ user, onLogout }: ProfileProps) {
    const initial = user.username.charAt(0).toUpperCase()

    const bookInfo = useBookSearch()

    const [favouriteBooks, setFavouriteBooks] = useState<(Work | null)[]>([
        null, null, null, null,
    ])
    const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Work[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [isSavingFavourite, setIsSavingFavourite] = useState(false)
    const [searchError, setSearchError] = useState('')
    const [profileError, setProfileError] = useState('')
    const [isSavingFavouriteBook, setIsSavingFavouriteBook] = useState(false)

    const [bookLists, setBookLists] = useState<BookListWithWorks[]>([])
    const [isLoadingLists, setIsLoadingLists] = useState(true)
    const [listError, setListError] = useState('')

    const [isCreateListModalOpen, setIsCreateListModalOpen] = useState(false)
    const [newListTitle, setNewListTitle] = useState('')
    const [newListDescription, setNewListDescription] = useState('')
    const [newListRanked, setNewListRanked] = useState(false)
    const [isCreatingList, setIsCreatingList] = useState(false)

    // These states are separate so the full-list popup and add-book popup
    // can be open at the same time.
    const [viewingListId, setViewingListId] = useState<string | null>(null)
    const [selectedListId, setSelectedListId] = useState<string | null>(null)

    const [editingListId, setEditingListId] = useState<string | null>(null)
    const [editListTitle, setEditListTitle] = useState('')
    const [editListDescription, setEditListDescription] = useState('')
    const [editListRanked, setEditListRanked] = useState(false)
    const [isSavingList, setIsSavingList] = useState(false)

    const [listSearchQuery, setListSearchQuery] = useState('')
    const [listSearchResults, setListSearchResults] = useState<Work[]>([])
    const [isSearchingList, setIsSearchingList] = useState(false)
    const [isAddingBook, setIsAddingBook] = useState(false)
    const [listSearchError, setListSearchError] = useState('')
    const [loadedBookListIds, setLoadedBookListIds] = useState<string[]>([])
    const [loadingBookListId, setLoadingBookListId] = useState<string | null>(null)
    const [listLoadingError, setListLoadingError] = useState('')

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
        return () => { cancelled = true }
    }, [])

    useEffect(() => {
        let cancelled = false

        async function loadBookLists() {
            try {
                const savedLists = await getBookLists()

                const listsWithPreviews = await Promise.all(
                    savedLists.map(async list => ({
                        ...list,
                        books: await Promise.all(
                            list.items.slice(0, 5).map(async item => ({
                                ...item,
                                work: await getWork(item.workId),
                            }))
                        ),
                    }))
                )

                if (!cancelled) {
                    setBookLists(listsWithPreviews)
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

    async function openBookList(listId: string) {
        setViewingListId(listId)
        setListLoadingError('')

        // Don't fetch the same list again if it has already been loaded.
        if (loadedBookListIds.includes(listId)) return

        const list = bookLists.find(item => item.id === listId)
        if (!list) return

        setLoadingBookListId(listId)

        try {
            const fullBooks = await Promise.all(
                list.items.map(async item => ({
                    ...item,
                    work: await getFullWork(item.workId),
                }))
            )

            setBookLists(current =>
                current.map(item =>
                    item.id === listId
                        ? { ...item, books: fullBooks }
                        : item
                )
            )

            setLoadedBookListIds(current =>
                current.includes(listId) ? current : [...current, listId]
            )
        } catch (error) {
            console.error('Could not load full book list:', error)
            setListLoadingError('Could not load the books in this list. Please try again.')
        } finally {
            setLoadingBookListId(current =>
                current === listId ? null : current
            )
        }
    }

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
            setFavouriteBooks(current =>
                current.map((currentBook, index) =>
                    index === selectedSlot ? book : currentBook
                )
            )
            setSelectedSlot(null)
        } catch (error) {
            setSearchError(
                error instanceof Error ? error.message : 'Could not save favourite book.'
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
            setFavouriteBooks(current =>
                current.map((book, index) => index === slot ? null : book)
            )
        } catch (error) {
            setProfileError(
                error instanceof Error ? error.message : 'Could not remove favourite book.'
            )
        } finally {
            setIsSavingFavouriteBook(false)
        }
    }

    async function handleCreateList(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!newListTitle.trim()) return

        setIsCreatingList(true)
        setListError('')

        try {
            const list = await createBookList(
                newListTitle.trim(),
                newListDescription.trim(),
                newListRanked
            )

            setBookLists(current => [{ ...list, books: [] }, ...current])
            setNewListTitle('')
            setNewListDescription('')
            setNewListRanked(false)
            setIsCreateListModalOpen(false)
        } catch (error) {
            setListError(
                error instanceof Error ? error.message : 'Could not create your list.'
            )
        } finally {
            setIsCreatingList(false)
        }
    }

    async function handleSaveListChanges(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!editingListId || !editListTitle.trim()) return

        setIsSavingList(true)
        setListError('')

        try {
            const updated = await updateBookList(editingListId, {
                title: editListTitle.trim(),
                description: editListDescription.trim(),
                isRanked: editListRanked,
            })

            setBookLists(current =>
                current.map(list =>
                    list.id === editingListId
                        ? { ...list, ...updated }
                        : list
                )
            )
            setEditingListId(null)
        } catch (error) {
            setListError(
                error instanceof Error ? error.message : 'Could not update the list.'
            )
        } finally {
            setIsSavingList(false)
        }
    }

    function openEditList(list: BookListWithWorks) {
        setEditingListId(list.id)
        setEditListTitle(list.title)
        setEditListDescription(list.description ?? '')
        setEditListRanked(list.isRanked)
    }

    async function handleDeleteList(listId: string) {
        if (!window.confirm('Are you sure you want to delete this list?')) return

        setListError('')

        try {
            await deleteBookList(listId)

            setBookLists(current => current.filter(list => list.id !== listId))

            setLoadedBookListIds(current =>
                current.filter(id => id !== listId)
            )

            if (viewingListId === listId) setViewingListId(null)
            if (selectedListId === listId) setSelectedListId(null)
        } catch (error) {
            setListError(
                error instanceof Error ? error.message : 'Could not delete the list.'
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

        const targetList = bookLists.find(list => list.id === selectedListId)
        if (!targetList) return

        const isListLoaded = loadedBookListIds.includes(selectedListId)
        const shouldAddToPreview = targetList.items.length < 5

        setIsAddingBook(true)
        setListSearchError('')

        try {
            const item = await addBookToList(selectedListId, book.work_id)

            // Fully loaded lists need full book details.
            // Unloaded lists only need details if the new book enters the first five.
            const addedWork = isListLoaded
                ? await getFullWork(item.workId)
                : shouldAddToPreview
                    ? await getWork(item.workId)
                    : null

            setBookLists(current =>
                current.map(list => {
                    if (list.id !== selectedListId) return list

                    const nextItems = [...list.items, item].sort(
                        (a, b) => a.position - b.position
                    )

                    const nextBooks = addedWork
                        ? [...list.books, { ...item, work: addedWork }].sort(
                            (a, b) => a.position - b.position
                        )
                        : list.books

                    return {
                        ...list,
                        items: nextItems,
                        books: nextBooks,
                    }
                })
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

                    // Preserve every item, including books not currently loaded.
                    const remainingItems = list.items
                        .filter(item => item.id !== itemId)
                        .map((item, index) => ({
                            ...item,
                            position: index + 1,
                        }))

                    // Update only the books currently loaded in memory.
                    const remainingBooks = list.books
                        .filter(book => book.id !== itemId)
                        .map(book => {
                            const updatedItem = remainingItems.find(
                                item => item.id === book.id
                            )

                            return {
                                ...book,
                                position: updatedItem?.position ?? book.position,
                            }
                        })

                    return {
                        ...list,
                        items: remainingItems,
                        books: remainingBooks,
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

        const originalBooks = list.books
        const originalItems = list.items

        const currentIndex = list.books.findIndex(book => book.id === itemId)
        const targetIndex = currentIndex + direction

        if (currentIndex < 0 || targetIndex < 0 || targetIndex >= list.books.length) return

        const reorderedBooks = [...list.books]
        const [movedBook] = reorderedBooks.splice(currentIndex, 1)
        reorderedBooks.splice(targetIndex, 0, movedBook)

        const itemIds = reorderedBooks.map(book => book.id)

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

            // Restore the original data for this list only.
            setBookLists(current =>
                current.map(item =>
                    item.id === listId
                        ? {
                            ...item,
                            items: originalItems,
                            books: originalBooks,
                        }
                        : item
                )
            )
        }
    }

    const selectedList = bookLists.find(list => list.id === viewingListId)

    return (
        <main className="dashboard">
            <Navigation onLogout={onLogout} />

            <section className="dashboard-content">
                <div className="profile-overview">
                    <section className="profile-header">
                        <div className="profile-avatar">{initial}</div>
                        <div className="profile-identity">
                            <h1>{user.username}</h1>
                        </div>
                    </section>

                    <section className="favourite-books-section">
                        <div className="profile-section-heading">
                            <h2>Favourite Books</h2>
                        </div>

                        {profileError && <p className="search-error">{profileError}</p>}

                        <div className="favourite-books-grid">
                            {favouriteBooks.map((book, index) => (
                                <div className="favourite-book-card" key={index}>
                                    <button
                                        className="favourite-book-slot"
                                        type="button"
                                        onClick={() => {
                                            if (book) {
                                                void bookInfo.handleSelectWork(book.work_id)
                                            } else {
                                                openBookSearch(index)
                                            }
                                        }}
                                        aria-label={
                                            book
                                                ? `View information about ${book.title}`
                                                : `Choose favourite book ${index + 1}`
                                        }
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

                    <section className="custom-book-lists-section">
                        <div className="profile-section-heading">
                            <h2>My Lists</h2>
                            <button
                                type="button"
                                className="book-list-add-button"
                                onClick={() => {
                                    setListError('')
                                    setIsCreateListModalOpen(true)
                                }}
                            >
                                + New List
                            </button>
                        </div>

                        {listError && <p className="search-error">{listError}</p>}

                        {isLoadingLists ? (
                            <p>Loading your lists...</p>
                        ) : bookLists.length === 0 ? (
                            <p className="empty-book-lists">
                                You haven't created any lists yet.
                            </p>
                        ) : (
                            <div className="book-lists-grid">
                                {bookLists.map(list => (
                                    <article
                                        className="book-list-card book-list-preview"
                                        key={list.id}
                                    >
                                        <button
                                            type="button"
                                            className="book-list-preview-open"
                                            onClick={() => void openBookList(list.id)}
                                        >
                                            <div className="book-list-header">
                                                <div>
                                                    <h3>{list.title}</h3>
                                                    {list.description && <p>{list.description}</p>}
                                                    <small>
                                                        {list.isRanked ? 'Ranked' : 'Unranked'}
                                                        {' · '}
                                                        {list.items.length} books
                                                    </small>
                                                </div>
                                            </div>
                                        </button>

                                        <div className="book-list-books book-list-preview-covers">
                                            {list.books.slice(0, 5).map(book => (
                                                <button
                                                    key={book.id}
                                                    type="button"
                                                    className="book-list-preview-book"
                                                    title={`View ${book.work.title}`}
                                                    onClick={() => {
                                                        void bookInfo.handleSelectWork(
                                                            book.work.work_id
                                                        )
                                                    }}
                                                >
                                                    {book.work.cover_image_url ? (
                                                        <img
                                                            src={book.work.cover_image_url}
                                                            alt={`Cover of ${book.work.title}`}
                                                        />
                                                    ) : (
                                                        <span className="book-list-cover-placeholder">
                                                            ▤
                                                        </span>
                                                    )}
                                                </button>
                                            ))}
                                            {list.items.length === 0 && (
                                                <span className="empty-book-list-preview">
                                                    No books added yet
                                                </span>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </section>

            {/* Create list popup */}
            {isCreateListModalOpen && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => !isCreatingList && setIsCreateListModalOpen(false)}
                >
                    <section
                        className="favourite-book-modal book-list-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="create-list-modal-title"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="favourite-book-modal-close"
                            type="button"
                            onClick={() => setIsCreateListModalOpen(false)}
                            disabled={isCreatingList}
                            aria-label="Close popup"
                        >
                            ×
                        </button>

                        <h2 id="create-list-modal-title">Create a New List</h2>

                        <form className="create-book-list-form" onSubmit={handleCreateList}>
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

                            {listError && <p className="search-error">{listError}</p>}

                            <button type="submit" disabled={isCreatingList}>
                                {isCreatingList ? 'Creating...' : 'Create List'}
                            </button>
                        </form>
                    </section>
                </div>
            )}


            {/* Full list popup */}
            {selectedList && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => !isAddingBook && setViewingListId(null)}
                >
                    <section
                        className="favourite-book-modal book-list-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="full-list-modal-title"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="favourite-book-modal-close"
                            type="button"
                            onClick={() => setViewingListId(null)}
                            aria-label="Close popup"
                            disabled={isAddingBook}
                        >
                            ×
                        </button>

                        <h2 id="full-list-modal-title">{selectedList.title}</h2>
                        {selectedList.description && <p>{selectedList.description}</p>}

                        <div className="book-list-modal-actions">
                            <button type="button" onClick={() => openEditList(selectedList)}>
                                Edit List
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteList(selectedList.id)}
                            >
                                Delete List
                            </button>
                        </div>

                        <p className="book-list-mode-label">
                            {selectedList.isRanked ? 'Ranked list' : 'Unranked list'}
                        </p>

                        <div className="book-list-books">
                            {loadingBookListId === selectedList.id ? (
                                <p>Loading books...</p>
                            ) : listLoadingError ? (
                                <div>
                                    <p className="search-error">{listLoadingError}</p>
                                    <button
                                        type="button"
                                        onClick={() => void openBookList(selectedList.id)}
                                    >
                                        Try Again
                                    </button>
                                </div>
                            ) : selectedList.books.length === 0 ? (
                                <p className="empty-book-list-preview">
                                    No books added yet
                                </p>
                            ) : (
                                selectedList.books.map((book, index) => (
                                    <div className="book-list-book" key={book.id}>
                                        {selectedList.isRanked && (
                                            <span className="book-list-rank">{index + 1}</span>
                                        )}

                                        <button
                                            type="button"
                                            className="book-list-book-info"
                                            onClick={() => {
                                                void bookInfo.handleSelectWork(book.work.work_id)
                                            }}
                                            title={`View information about ${book.work.title}`}
                                        >
                                            {book.work.cover_image_url ? (
                                                <img
                                                    src={book.work.cover_image_url}
                                                    alt={`Cover of ${book.work.title}`}
                                                />
                                            ) : (
                                                <span className="book-list-cover-placeholder">
                                                    ▤
                                                </span>
                                            )}

                                            <span className="book-list-book-title">
                                                {book.work.title}
                                            </span>
                                        </button>

                                        <div className="book-list-book-actions">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleMoveBook(selectedList.id, book.id, -1)
                                                }
                                                disabled={index === 0}
                                                aria-label="Move book up"
                                                title="Move up"
                                            >
                                                ↑
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleMoveBook(selectedList.id, book.id, 1)
                                                }
                                                disabled={index === selectedList.books.length - 1}
                                                aria-label="Move book down"
                                                title="Move down"
                                            >
                                                ↓
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleRemoveListBook(selectedList.id, book.id)
                                                }
                                                aria-label={`Remove ${book.work.title}`}
                                                title="Remove book"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <button
                            className="book-list-add-button"
                            type="button"
                            onClick={() => openListBookSearch(selectedList.id)}
                            disabled={loadingBookListId === selectedList.id}
                        >
                            + Add a Book
                        </button>
                    </section>
                </div>
            )}


            {/* Edit list popup */}
            {editingListId && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => !isSavingList && setEditingListId(null)}
                >
                    <section
                        className="favourite-book-modal book-list-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-list-modal-title"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="favourite-book-modal-close"
                            type="button"
                            onClick={() => setEditingListId(null)}
                            disabled={isSavingList}
                            aria-label="Close popup"
                        >
                            ×
                        </button>

                        <h2 id="edit-list-modal-title">Edit List</h2>

                        <form className="create-book-list-form" onSubmit={handleSaveListChanges}>
                            <input
                                type="text"
                                value={editListTitle}
                                onChange={event => setEditListTitle(event.target.value)}
                                placeholder="List title"
                                maxLength={100}
                                required
                            />

                            <textarea
                                value={editListDescription}
                                onChange={event => setEditListDescription(event.target.value)}
                                placeholder="Description (optional)"
                                maxLength={500}
                                rows={3}
                            />

                            <label className="book-list-ranked-option">
                                <input
                                    type="checkbox"
                                    checked={editListRanked}
                                    onChange={event => setEditListRanked(event.target.checked)}
                                />
                                Rank the books in this list
                            </label>

                            <button type="submit" disabled={isSavingList}>
                                {isSavingList ? 'Saving...' : 'Save Changes'}
                            </button>
                        </form>
                    </section>
                </div>
            )}

            {/* Favourite book search popup */}
            {selectedSlot !== null && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => !isSavingFavourite && setSelectedSlot(null)}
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

                        <h2 id="favourite-book-modal-title">Choose a Favourite Book</h2>

                        <form className="favourite-book-search" onSubmit={handleSearch}>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={event => setSearchQuery(event.target.value)}
                                placeholder="Search for a book..."
                                autoFocus
                                disabled={isSavingFavourite}
                            />
                            <button type="submit" disabled={isSearching || isSavingFavourite}>
                                {isSearching ? 'Searching...' : 'Search'}
                            </button>
                        </form>

                        {searchError && <p className="search-error">{searchError}</p>}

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
                                            <div className="favourite-book-result-placeholder">▤</div>
                                        )}
                                        <span>{book.title}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {isSavingFavourite && <p>Saving favourite book...</p>}
                    </section>
                </div>
            )}

            {/* Add book to list popup */}
            {selectedListId !== null && (
                <div
                    className="favourite-book-modal-overlay"
                    onClick={() => !isAddingBook && setSelectedListId(null)}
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

                        <h2 id="list-book-modal-title">Add a Book to Your List</h2>

                        <form className="favourite-book-search" onSubmit={handleListSearch}>
                            <input
                                type="text"
                                value={listSearchQuery}
                                onChange={event => setListSearchQuery(event.target.value)}
                                placeholder="Search for a book..."
                                autoFocus
                                disabled={isAddingBook}
                            />
                            <button type="submit" disabled={isSearchingList || isAddingBook}>
                                {isSearchingList ? 'Searching...' : 'Search'}
                            </button>
                        </form>

                        {listSearchError && <p className="search-error">{listSearchError}</p>}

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
                                            <div className="favourite-book-result-placeholder">▤</div>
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

            {/* Shared book, author and series information popup */}
            {bookInfo.isLoadingItem && (
                <div className="information-modal-overlay">
                    <section className="information-modal" role="dialog" aria-modal="true">
                        <p>Loading information...</p>
                    </section>
                </div>
            )}

            {bookInfo.searchError && (
                <p className="search-error">{bookInfo.searchError}</p>
            )}

            {bookInfo.selectedItem && (
                <InformationModal
                    selectedItem={bookInfo.selectedItem}
                    onClose={() => bookInfo.setSelectedItem(null)}
                    onSelectWork={bookInfo.handleSelectWork}
                    onSelectAuthor={bookInfo.handleSelectAuthor}
                    onSelectSeries={bookInfo.handleSelectSeries}
                />
            )}
        </main>
    )
}

export default Profile
