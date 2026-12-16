import AuthGuard from "@/components/AuthGuard";
import DashboardShell from "@/components/DashboardShell";

// This file stays a server component. The part that needs state (the mobile menu)
// lives in DashboardShell, which is a client component.
export default function DashboardLayout({ children }) {
    return (
        <AuthGuard>
            <DashboardShell>{children}</DashboardShell>
        </AuthGuard>
    );
}