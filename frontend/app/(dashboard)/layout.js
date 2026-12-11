import Topbar from "@/components/Topbar";
import Sidebar from "@/components/Sidebar";
import AuthGuard from "@/components/AuthGuard";

export default function DashboardLayout({ children }) {
    return (
        <AuthGuard>
            <div className="flex">
                <Sidebar />
                <div className="flex-1 min-h-screen bg-slate-100">
                    <Topbar />
                    {children}
                </div>
            </div>
        </AuthGuard>
    );
}