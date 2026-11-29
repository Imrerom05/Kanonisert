
import type { FormEvent } from 'react'

interface CreateBookListPopupProps {
    title: string
    description: string
    isRanked: boolean
    isCreating: boolean
    error: string
    onTitleChange: (value: string) => void
    onDescriptionChange: (value: string) => void
    onRankedChange: (value: boolean) => void
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
    onClose: () => void
}

function CreateBookListPopup({
    title,
    description,
    isRanked,
    isCreating,
    error,
    onTitleChange,
    onDescriptionChange,
    onRankedChange,
    onSubmit,
    onClose,
}: CreateBookListPopupProps) {
    return (
        <div
            className="favourite-book-modal-overlay"
            onClick={() => !isCreating && onClose()}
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
                    onClick={onClose}
                    disabled={isCreating}
                    aria-label="Close popup"
                >
                    ×
                </button>

                <h2 id="create-list-modal-title">Create a New List</h2>

                <form className="create-book-list-form" onSubmit={onSubmit}>
                    <input
                        type="text"
                        value={title}
                        onChange={event => onTitleChange(event.target.value)}
                        placeholder="List title"
                        maxLength={100}
                        required
                    />

                    <textarea
                        value={description}
                        onChange={event => onDescriptionChange(event.target.value)}
                        placeholder="Description (optional)"
                        maxLength={500}
                        rows={3}
                    />

                    <label className="book-list-ranked-option">
                        <input
                            type="checkbox"
                            checked={isRanked}
                            onChange={event => onRankedChange(event.target.checked)}
                        />
                        Rank the books in this list
                    </label>

                    {error && <p className="search-error">{error}</p>}

                    <button type="submit" disabled={isCreating}>
                        {isCreating ? 'Creating...' : 'Create List'}
                    </button>
                </form>
            </section>
        </div>
    )
}

export default CreateBookListPopup
