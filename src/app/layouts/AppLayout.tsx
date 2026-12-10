import { Outlet, useNavigation } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";

export default function AppLayout() {
    // The current page stays visible while the next route's code loads: show that it is coming.
    const isNavigating = useNavigation().state === "loading";

    return (
        <div className="min-h-screen bg-background text-foreground">
            {isNavigating && (
                <div
                    role="progressbar"
                    aria-label="Loading page"
                    className="fixed inset-x-0 top-0 z-[60] h-0.5 animate-pulse bg-primary"
                />
            )}
            <Navbar />
            <main>
                <Outlet />
            </main>
        </div>
    );
}
