"use client";

import { useEffect, useState } from "react";
import { FaCartShopping, FaUsers, FaSackDollar, FaBox } from "react-icons/fa6";
import StatCard from "@/components/StatCard";
import { api } from "@/lib/api";

// days: the period used for the growth percentages (7, 30 or 90). Default: 30
export default function DashboardStats({ days = 30 }) {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState(false);

    // This runs once when the component appears, and again every time "days" changes
    useEffect(() => {
        // If "days" changes before the answer arrives, this old request must be ignored
        let cancelled = false;

        setError(false);
        api(`/api/dashboard/summary?days=${days}`)
            .then((result) => {
                if (cancelled) return;
                if (result.success) setStats(result.data);
                else setError(true);
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });

        // Cleanup: React calls this just before the effect runs again (or the component is removed)
        return () => {
            cancelled = true;
        };
    }, [days]);

    function show(text) {
        if (error) return "-";
        if (!stats) return "...";
        return text;
    }

    return (
        // 1 card per row on a phone, 2 on a tablet, 4 on a laptop
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Orders" value={show(stats?.orders.toLocaleString())} growth={stats?.growth.orders} icon={FaCartShopping} color="from-blue-500 to-blue-700" bg="from-blue-50 to-blue-100" />
            <StatCard title="Total Customers" value={show(stats?.customers.toLocaleString())} growth={stats?.growth.customers} icon={FaUsers} color="from-green-500 to-green-700" bg="from-green-50 to-sky-50" />
            <StatCard title="Total Revenue" value={show("$" + stats?.revenue.toLocaleString())} growth={stats?.growth.revenue} icon={FaSackDollar} color="from-violet-500 to-violet-800" bg="from-violet-100 to-indigo-100" />
            <StatCard title="Total Products" value={show(stats?.products.toLocaleString())} growth={stats?.growth.products} icon={FaBox} color="from-amber-400 to-amber-600" bg="from-amber-50 to-orange-100" />
        </div>
    );
}