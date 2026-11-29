
import type { BookListWithWorks } from '../../api/bookLists'

interface BookListPopupProps {
    list: BookListWithWorks
    onClose: () => void
    onEdit: () => void
    onDelete: () => void
    onAddBook: () => void
    onRemoveBook: (itemId: string) => void
    onMoveBook: (itemId: string, direction: -1 | 1) => void
    onSelectBook: (workId: number) => void
}

function BookListPopup({
    list,
    onClose,
    onEdit,
    onDelete,
    onAddBook,
    onRemoveBook,
    onMoveBook,
    onSelectBook,
}: BookListPopupProps) {
    return (
        <div
            className="favourite-book-modal-overlay"
            onClick={onClose}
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
                    onClick={onClose}
                    aria-label="Close popup"
                >
                    ×
                </button>

                <h2 id="full-list-modal-title">{list.title}</h2>

                {list.description && <p>{list.description}</p>}

                <div className="book-list-modal-actions">
                    <button type="button" onClick={onEdit}>
                        Edit List
                    </button>
                    <button type="button" onClick={onDelete}>
                        Delete List
                    </button>
                </div>

                <p className="book-list-mode-label">
                    {list.isRanked ? 'Ranked list' : 'Unranked list'}
                </p>

                <div className="book-list-books">
                    {list.books.map((book, index) => (
                        <div className="book-list-book" key={book.id}>
                            {list.isRanked && (
                                <span className="book-list-rank">
                                    {index + 1}
                                </span>
                            )}

                            <button
                                type="button"
                                className="book-list-book-info"
                                onClick={() => onSelectBook(book.work.work_id)}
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
                                    onClick={() => onMoveBook(book.id, -1)}
                                    disabled={index === 0}
                                    aria-label="Move book up"
                                    title="Move up"
                                >
                                    ↑
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onMoveBook(book.id, 1)}
                                    disabled={index === list.books.length - 1}
                                    aria-label="Move book down"
                                    title="Move down"
                                >
                                    ↓
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onRemoveBook(book.id)}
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
                    onClick={onAddBook}
                >
                    + Add a Book
                </button>
            </section>
        </div>
    )
}

export default BookListPopup
