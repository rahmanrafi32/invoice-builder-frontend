import { Edit2, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Client } from "@/types/api";

interface ClientCardProps {
    client: Client;
    isDeleting: boolean;
    onEdit(client: Client): void;
    onDelete(client: Client): void;
}

/** Only http(s) links are rendered as links (a stored `javascript:` URL must never be clickable). */
function safeWebsiteUrl(website: string): string | null {
    const candidate = /^[a-z][a-z\d+.-]*:/i.test(website) ? website : `https://${website}`;
    try {
        const url = new URL(candidate);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
        return null;
    }
}

export function ClientCard({ client, isDeleting, onEdit, onDelete }: ClientCardProps) {
    const websiteUrl = client.website ? safeWebsiteUrl(client.website) : null;
    const location = [client.city, client.country].filter(Boolean).join(", ");

    return (
        <Card className="hover:shadow-md transition-all duration-200 border-border/50 hover:border-border">
            <CardHeader>
                <CardTitle className="text-base">
                    <h2>{client.name}</h2>
                </CardTitle>
                <CardDescription className="text-xs mt-1 break-all">{client.email}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <dl className="grid grid-cols-2 gap-3 py-2">
                    <div>
                        <dt className="text-xs font-medium text-muted-foreground mb-1">Phone</dt>
                        <dd className="text-sm font-medium text-foreground">
                            {client.phone || "—"}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs font-medium text-muted-foreground mb-1">Location</dt>
                        <dd className="text-sm font-medium text-foreground">{location || "—"}</dd>
                    </div>
                </dl>
                {client.address && (
                    <div className="pt-2 border-t">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Address</p>
                        <p className="text-xs text-foreground line-clamp-2">{client.address}</p>
                    </div>
                )}
                {client.website && (
                    <div className="pt-2 border-t">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Website</p>
                        {websiteUrl ? (
                            <a
                                href={websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-xs text-primary hover:underline truncate"
                            >
                                {client.website}
                            </a>
                        ) : (
                            <p className="text-xs truncate">{client.website}</p>
                        )}
                    </div>
                )}
                <div className="flex gap-2 pt-4 border-t">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(client)}
                        className="flex-1 text-xs h-9"
                        aria-label={`Edit ${client.name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5 mr-1" aria-hidden />
                        Edit
                    </Button>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                disabled={isDeleting}
                                className="flex-1 text-xs h-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                                aria-label={`Delete ${client.name}`}
                            >
                                {isDeleting ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                ) : (
                                    <>
                                        <Trash2 className="h-3.5 w-3.5 mr-1" aria-hidden />
                                        Delete
                                    </>
                                )}
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Delete Client</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to delete{" "}
                                    <span className="font-semibold text-foreground">
                                        {client.name}
                                    </span>
                                    ? You will no longer be able to invoice this client. Existing
                                    invoices are kept.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => onDelete(client)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                    Delete Client
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </CardContent>
        </Card>
    );
}
