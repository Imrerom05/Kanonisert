
import type { FormEvent } from 'react'

interface EditBookListPopupProps {
    title: string
    description: string
    isRanked: boolean
    isSaving: boolean
    onTitleChange: (value: string) => void
    onDescriptionChange: (value: string) => void
    onRankedChange: (value: boolean) => void
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
    onClose: () => void
}

function EditBookListPopup({
    title,
    description,
    isRanked,
    isSaving,
    onTitleChange,
    onDescriptionChange,
    onRankedChange,
    onSubmit,
    onClose,
}: EditBookListPopupProps) {
    return (
        <div
            className="favourite-book-modal-overlay"
            onClick={() => !isSaving && onClose()}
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
                    onClick={onClose}
                    disabled={isSaving}
                    aria-label="Close popup"
                >
                    ×
                </button>

                <h2 id="edit-list-modal-title">Edit List</h2>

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

                    <button type="submit" disabled={isSaving}>
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </form>
            </section>
        </div>
    )
}

export default EditBookListPopup
