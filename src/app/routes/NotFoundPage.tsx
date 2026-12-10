import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
    return (
        <main className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-md text-center space-y-4">
                <p className="text-sm font-semibold text-primary">404</p>
                <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
                <p className="text-muted-foreground">
                    The page you are looking for does not exist or has been moved.
                </p>
                <Button asChild>
                    <Link to="/">Back to dashboard</Link>
                </Button>
            </div>
        </main>
    );
}
