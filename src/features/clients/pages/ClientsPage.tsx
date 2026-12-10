import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationBar } from "@/components/common/PaginationBar";
import { QueryError } from "@/components/common/QueryError";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { readPage, withParams } from "@/lib/search-params";
import type { Client } from "@/types/api";
import { useClients, useDeleteClient } from "../api";
import { ClientCard } from "../components/ClientCard";
import { ClientFormDialog } from "../components/ClientFormDialog";

const PAGE_SIZE = 12;

export default function ClientsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const page = readPage(searchParams);
    const search = searchParams.get("q") ?? "";

    const [searchInput, setSearchInput] = useState(search);
    const debouncedSearch = useDebouncedValue(searchInput.trim());

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<Client | null>(null);

    const clients = useClients({ page, limit: PAGE_SIZE, search });
    const deleteClient = useDeleteClient();

    // The search box and the URL stay in sync both ways: typing updates the URL once the user
    // pauses; back/forward navigation updates the box.
    const lastSyncedSearch = useRef(search);
    useEffect(() => {
        if (search !== lastSyncedSearch.current) {
            lastSyncedSearch.current = search;
            setSearchInput(search);
        }
    }, [search]);
    useEffect(() => {
        if (debouncedSearch !== lastSyncedSearch.current) {
            lastSyncedSearch.current = debouncedSearch;
            setSearchParams((prev) => withParams(prev, { q: debouncedSearch, page: null }), {
                replace: true,
            });
        }
    }, [debouncedSearch, setSearchParams]);

    // Deleting the last client of the last page: go back to the previous page.
    const totalPages = clients.data?.totalPages ?? 1;
    useEffect(() => {
        if (clients.data && page > Math.max(1, totalPages)) {
            setSearchParams((prev) => withParams(prev, { page: Math.max(1, totalPages) }), {
                replace: true,
            });
        }
    }, [clients.data, page, totalPages, setSearchParams]);

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
    };
    const openEdit = (client: Client) => {
        setEditing(client);
        setDialogOpen(true);
    };
    const handleDelete = (client: Client) =>
        deleteClient.mutate(client.id, {
            onSuccess: () => toast.success("Client deleted successfully!"),
        });

    const total = clients.data?.total ?? 0;
    const hasNoClientsAtAll = clients.data && total === 0 && !search;

    return (
        <div className="min-h-screen bg-background">
            <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
                <div className="flex items-center justify-between gap-4">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                                Clients
                            </h1>
                            {clients.data && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                                    {total > 0 ? `${total} total` : "New"}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Manage and organize all your clients in one central place
                        </p>
                    </div>
                    {!hasNoClientsAtAll && (
                        <Button
                            onClick={openCreate}
                            className="gap-2 shadow-sm hover:shadow-md transition-all"
                            aria-label="New Client"
                        >
                            <Plus className="h-4 w-4" aria-hidden />
                            <span className="hidden sm:inline">New Client</span>
                        </Button>
                    )}
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-8 space-y-6">
                {!hasNoClientsAtAll && (
                    <div className="relative max-w-sm">
                        <Search
                            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            type="search"
                            placeholder="Search clients by name"
                            aria-label="Search clients by name"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            className="pl-9"
                        />
                    </div>
                )}

                {clients.isPending ? (
                    <ClientGridSkeleton />
                ) : clients.isError ? (
                    <QueryError
                        error={clients.error}
                        title="Could not load clients"
                        onRetry={() => void clients.refetch()}
                    />
                ) : hasNoClientsAtAll ? (
                    <EmptyState onCreate={openCreate} />
                ) : total === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                        No clients match “{search}”.
                    </p>
                ) : (
                    <>
                        <p className="text-sm text-muted-foreground" aria-live="polite">
                            Showing{" "}
                            <span className="font-semibold text-foreground">
                                {clients.data.data.length}
                            </span>{" "}
                            of <span className="font-semibold text-foreground">{total}</span>{" "}
                            {total === 1 ? "client" : "clients"}
                        </p>
                        <div
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 transition-opacity aria-busy:opacity-60"
                            aria-busy={clients.isFetching}
                        >
                            {clients.data.data.map((client) => (
                                <ClientCard
                                    key={client.id}
                                    client={client}
                                    isDeleting={
                                        deleteClient.isPending &&
                                        deleteClient.variables === client.id
                                    }
                                    onEdit={openEdit}
                                    onDelete={handleDelete}
                                />
                            ))}
                        </div>
                        <PaginationBar
                            page={page}
                            totalPages={totalPages}
                            disabled={clients.isFetching}
                            onPageChange={(next) =>
                                setSearchParams((prev) => withParams(prev, { page: next }))
                            }
                        />
                    </>
                )}
            </div>

            <ClientFormDialog open={dialogOpen} onOpenChange={setDialogOpen} client={editing} />
        </div>
    );
}

function EmptyState({ onCreate }: { onCreate(): void }) {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <Card className="w-full max-w-md border-dashed">
                <CardContent className="pt-12 text-center">
                    <div className="mb-6">
                        <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-4">
                            <Plus className="h-8 w-8 text-primary" aria-hidden />
                        </div>
                    </div>
                    <h2 className="text-xl font-semibold mb-2">No Clients Yet</h2>
                    <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
                        Start by adding your first client. Clients store all the essential
                        information you need to generate professional invoices quickly and
                        efficiently.
                    </p>
                    <Button onClick={onCreate} className="w-full gap-2" size="lg">
                        <Plus className="h-4 w-4" aria-hidden />
                        Create Your First Client
                    </Button>
                    <p className="text-xs text-muted-foreground mt-4">
                        💡 Tip: Keep your client information updated for accurate invoicing
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}

function ClientGridSkeleton() {
    return (
        <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            aria-label="Loading clients"
        >
            {Array.from({ length: 6 }, (_, i) => (
                <Card key={i}>
                    <CardHeader>
                        <Skeleton className="h-6 w-48 mb-2" />
                        <Skeleton className="h-4 w-64" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Skeleton className="h-4 w-16 mb-1" />
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-4 w-20 mb-1" />
                        <Skeleton className="h-5 w-40" />
                        <div className="flex gap-2 pt-4">
                            <Skeleton className="h-10 flex-1" />
                            <Skeleton className="h-10 flex-1" />
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
