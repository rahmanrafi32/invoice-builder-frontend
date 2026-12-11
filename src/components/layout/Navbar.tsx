import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { LogOut, Menu, Moon, Plus, Sun, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageLoader } from "@/components/common/PageLoader";
import { useAuth } from "@/features/auth/use-auth";

// The form pulls in the date picker; load it only when the dialog opens.
const InvoiceForm = lazy(() => import("@/features/invoices/components/InvoiceForm"));

export function Navbar() {
    const { resolvedTheme, setTheme } = useTheme();
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
    const isDark = resolvedTheme === "dark";

    const handleLogout = async () => {
        await logout();
        toast.success("Logged out successfully");
        navigate("/login", { replace: true });
    };

    return (
        <header className="flex items-center justify-between border-b bg-background/60 backdrop-blur supports-backdrop-filter:bg-background/60 px-4 sm:px-8 py-4">
            <Link
                to="/"
                className="flex items-center gap-2 hover:opacity-80 transition-opacity group"
            >
                <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <span className="text-sm font-bold text-primary" aria-hidden>
                        IB
                    </span>
                </span>
                <span className="text-lg sm:text-xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                    Invoice Builder
                </span>
            </Link>

            <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main">
                <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="gap-2" aria-label="Generate Invoice">
                            <Plus className="h-4 w-4" aria-hidden />
                            <span className="hidden sm:inline">Generate Invoice</span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[95vw] sm:max-w-125">
                        <DialogHeader>
                            <DialogTitle>Generate Invoice</DialogTitle>
                            <DialogDescription>
                                Creates the invoice and its PDF for the selected month.
                            </DialogDescription>
                        </DialogHeader>
                        <Suspense fallback={<PageLoader />}>
                            <InvoiceForm onSuccess={() => setInvoiceDialogOpen(false)} />
                        </Suspense>
                    </DialogContent>
                </Dialog>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" aria-label="Open menu">
                            <Menu className="h-4 w-4" aria-hidden />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        {user && (
                            <>
                                <DropdownMenuLabel className="font-normal">
                                    <div className="flex flex-col space-y-1">
                                        <p className="text-sm font-medium leading-none">
                                            {user.name || user.email}
                                        </p>
                                        <p className="text-xs leading-none text-muted-foreground">
                                            {user.email}
                                        </p>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                            </>
                        )}
                        <DropdownMenuItem asChild>
                            <Link to="/profile">
                                <User className="mr-2 h-4 w-4" aria-hidden />
                                <span>Profile</span>
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link to="/clients">
                                <Users className="mr-2 h-4 w-4" aria-hidden />
                                <span>Manage Clients</span>
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setTheme(isDark ? "light" : "dark")}>
                            {isDark ? (
                                <Sun className="mr-2 h-4 w-4" aria-hidden />
                            ) : (
                                <Moon className="mr-2 h-4 w-4" aria-hidden />
                            )}
                            <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onSelect={() => void handleLogout()}
                            className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950"
                        >
                            <LogOut className="mr-2 h-4 w-4" aria-hidden />
                            <span>Logout</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </nav>
        </header>
    );
}
