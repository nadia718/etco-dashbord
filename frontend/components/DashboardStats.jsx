"use client";

import { useEffect, useState } from "react";
import { FaCartShopping, FaUsers, FaSackDollar, FaBox } from "react-icons/fa6";
import StatCard from "@/components/StatCard";
import { api } from "@/lib/api";

export default function DashboardStats() {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        api("/api/dashboard/summary")
            .then((result) => {
                if (result.success) setStats(result.data);
                else setError(true);
            })
            .catch(() => setError(true));
    }, []);

    function show(text) {
        if (error) return "-";
        if (!stats) return "...";
        return text;
    }

    return (
        <div className="grid grid-cols-4 gap-4">
            <StatCard title="Total Orders" value={show(stats?.orders.toLocaleString())} change="12.5%" icon={FaCartShopping} color="from-blue-500 to-blue-700" bg="from-blue-50 to-blue-100" />
            <StatCard title="Total Customers" value={show(stats?.customers.toLocaleString())} change="8.2%" icon={FaUsers} color="from-green-500 to-green-700" bg="from-green-50 to-sky-50" />
            <StatCard title="Total Revenue" value={show("$" + stats?.revenue.toLocaleString())} change="15.6%" icon={FaSackDollar} color="from-violet-500 to-violet-800" bg="from-violet-100 to-indigo-100" />
            <StatCard title="Total Products" value={show(stats?.products.toLocaleString())} change="6.1%" icon={FaBox} color="from-amber-400 to-amber-600" bg="from-amber-50 to-orange-100" />
        </div>
    );
}