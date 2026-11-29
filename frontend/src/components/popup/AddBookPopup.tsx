
import type { FormEvent } from 'react'
import type { Work } from '../../types/work'

interface AddBookPopupProps {
    title: string
    query: string
    results: Work[]
    isSearching: boolean
    isBusy: boolean
    error: string
    busyMessage: string
    onQueryChange: (value: string) => void
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
    onSelectBook: (book: Work) => void
    onClose: () => void
}

function AddBookPopup({
    title,
    query,
    results,
    isSearching,
    isBusy,
    error,
    busyMessage,
    onQueryChange,
    onSubmit,
    onSelectBook,
    onClose,
}: AddBookPopupProps) {
    return (
        <div
            className="favourite-book-modal-overlay"
            onClick={() => !isBusy && onClose()}
        >
            <section
                className="favourite-book-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-book-modal-title"
                onClick={event => event.stopPropagation()}
            >
                <button
                    className="favourite-book-modal-close"
                    type="button"
                    onClick={onClose}
                    aria-label="Close popup"
                    disabled={isBusy}
                >
                    ×
                </button>

                <h2 id="add-book-modal-title">{title}</h2>

                <form className="favourite-book-search" onSubmit={onSubmit}>
                    <input
                        type="text"
                        value={query}
                        onChange={event => onQueryChange(event.target.value)}
                        placeholder="Search for a book..."
                        autoFocus
                        disabled={isBusy}
                    />

                    <button
                        type="submit"
                        disabled={isSearching || isBusy}
                    >
                        {isSearching ? 'Searching...' : 'Search'}
                    </button>
                </form>

                {error && <p className="search-error">{error}</p>}

                {results.length > 0 && (
                    <div className="favourite-book-search-results">
                        {results.map(book => (
                            <button
                                className="favourite-book-search-result"
                                key={book.work_id}
                                type="button"
                                disabled={isBusy}
                                onClick={() => onSelectBook(book)}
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

                {isBusy && <p>{busyMessage}</p>}
            </section>
        </div>
    )
}

export default AddBookPopup
