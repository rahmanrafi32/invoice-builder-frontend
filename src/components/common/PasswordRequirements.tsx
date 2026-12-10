import { Check, X } from "lucide-react";
import { PASSWORD_RULES } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";

export function PasswordRequirements({ password, id }: { password: string; id?: string }) {
    return (
        <div id={id} className="space-y-2 p-3 bg-muted/50 rounded-lg border border-border/50">
            <p className="text-xs font-semibold text-foreground">Password Requirements:</p>
            <ul className="space-y-1.5">
                {PASSWORD_RULES.map((rule) => {
                    const isMet = rule.test(password);
                    return (
                        <li key={rule.label} className="flex items-center gap-2 text-xs">
                            {isMet ? (
                                <Check className="h-4 w-4 text-green-600 shrink-0" aria-hidden />
                            ) : (
                                <X className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
                            )}
                            <span
                                className={cn(
                                    "transition-colors",
                                    isMet ? "text-green-600 font-medium" : "text-muted-foreground",
                                )}
                            >
                                {rule.label}
                                <span className="sr-only">{isMet ? " (met)" : " (not met)"}</span>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
