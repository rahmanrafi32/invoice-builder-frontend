import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { Button } from "@/components/ui/button";

/** After a deploy, an open tab may request a page chunk that no longer exists. */
function isChunkLoadError(error: unknown): boolean {
    return (
        error instanceof Error &&
        /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(
            error.message,
        )
    );
}

export function RouteErrorPage() {
    const error = useRouteError();
    const outdated = isChunkLoadError(error);

    const title = outdated
        ? "A new version is available"
        : isRouteErrorResponse(error)
          ? `${error.status} ${error.statusText}`
          : "Something went wrong";
    const description = outdated
        ? "Reload the page to get the latest version of Invoice Builder."
        : "An unexpected error occurred. Reloading the page usually helps.";

    return (
        <main className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-md text-center space-y-4">
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                <p className="text-muted-foreground">{description}</p>
                <div className="flex justify-center gap-3">
                    <Button onClick={() => window.location.reload()}>Reload</Button>
                    {!outdated && (
                        <Button variant="outline" asChild>
                            <Link to="/">Go to dashboard</Link>
                        </Button>
                    )}
                </div>
            </div>
        </main>
    );
}
