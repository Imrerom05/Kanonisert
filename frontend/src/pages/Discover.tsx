import Navigation from '../components/layout/Navigation'




interface DiscoverProps {
    onLogout: () => void
}


/**
 * Discover page.
 *
 * Will contain book discovery features
 * and recommendations in the future.
 */
function Discover({ onLogout }: DiscoverProps) {
    return (
        <main className="dashboard">
            <Navigation onLogout={onLogout} />

            <section className="dashboard-content">

                <div className="dashboard-welcome">
                    <h1>This page is not implemented yet</h1>
                </div>
            </section>
        </main>
    )
}

export default Discover