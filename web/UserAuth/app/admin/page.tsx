"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ShieldAlert, ShieldBan, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface User {
    userId: number;
    username: string;
    email: string;
    role: string;
    warningMarks: number;
    banned: boolean;
    createdAt: string;
}

interface Item {
    id: number;
    title: string;
    description: string;
    status: string;
    category: string;
    reporterName: string;
    createdAt: string;
    imagePath?: string;
}

export default function AdminDashboard() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const [users, setUsers] = useState<User[]>([]);
    const [items, setItems] = useState<Item[]>([]);
    const [activeTab, setActiveTab] = useState("users");

    useEffect(() => {
        const checkAccessAndFetchData = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }

            try {
                // Check if user is admin
                const meRes = await fetch("http://localhost:8080/api/users/me", {
                    headers: { "Authorization": `Bearer ${token}` }
                });

                if (meRes.ok) {
                    const meData = await meRes.json();
                    if (meData.role !== 'ADMIN') {
                        toast.error("You do not have permission to view this page.");
                        router.push("/");
                        return;
                    }
                } else {
                    router.push("/login");
                    return;
                }

                // Fetch Users and Items concurrently
                const [usersRes, itemsRes] = await Promise.all([
                    fetch("http://localhost:8080/api/admin/users", {
                        headers: { "Authorization": `Bearer ${token}` }
                    }),
                    fetch("http://localhost:8080/api/items", {
                        headers: { "Authorization": `Bearer ${token}` }
                    })
                ]);

                if (usersRes.ok && itemsRes.ok) {
                    setUsers(await usersRes.json());
                    setItems(await itemsRes.json());
                } else {
                    toast.error("Failed to load admin data.");
                }
            } catch (err) {
                console.error(err);
                toast.error("A network error occurred.");
            } finally {
                setIsLoading(false);
            }
        };

        checkAccessAndFetchData();
    }, [router]);

    const handleWarnUser = async (userId: number, currentWarnings: number) => {
        const token = localStorage.getItem("token");
        try {
            const res = await fetch(`http://localhost:8080/api/admin/users/${userId}/warn`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUsers(users.map(u => u.userId === userId ? { ...u, warningMarks: data.warningMarks } : u));
                toast.success("User warned successfully!");
            } else {
                const err = await res.json();
                toast.error(err.message || "Failed to warn user.");
            }
        } catch (error) {
            toast.error("Network error while warning user.");
        }
    };

    const handleToggleBan = async (userId: number, currentlyBanned: boolean) => {
        if (!confirm(`Are you sure you want to ${currentlyBanned ? 'unban' : 'ban'} this user?`)) return;

        const token = localStorage.getItem("token");
        try {
            const res = await fetch(`http://localhost:8080/api/admin/users/${userId}/ban`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUsers(users.map(u => u.userId === userId ? { ...u, banned: data.isBanned } : u));
                toast.success(`User ${data.isBanned ? 'banned' : 'unbanned'} successfully!`);
            } else {
                const err = await res.json();
                toast.error(err.message || "Failed to toggle ban status.");
            }
        } catch (error) {
            toast.error("Network error while updating ban status.");
        }
    };

    const handleDeleteItem = async (itemId: number) => {
        if (!confirm("Are you sure you want to delete this post? This action cannot be undone.")) return;

        const token = localStorage.getItem("token");
        try {
            const res = await fetch(`http://localhost:8080/api/admin/items/${itemId}`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (res.ok) {
                setItems(items.filter(i => i.id !== itemId));
                toast.success("Post deleted successfully!");
            } else {
                toast.error("Failed to delete post.");
            }
        } catch (error) {
            toast.error("Network error while deleting post.");
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-slate-950">
                <Loader2 className="h-10 w-10 animate-spin text-rose-800" />
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 px-4 py-8 relative overflow-hidden">
            <div className="absolute inset-0 z-0 bg-grid-pattern opacity-60 pointer-events-none" />

            <div className="container mx-auto px-4 py-8 relative z-10 max-w-6xl">
                <div className="mb-8 flex items-center gap-3">
                    <div className="p-3 bg-rose-100 dark:bg-rose-900/30 rounded-xl">
                        <ShieldAlert className="h-8 w-8 text-rose-800 dark:text-rose-400" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">Admin Dashboard</h1>
                        <p className="text-slate-600 dark:text-slate-400">Manage users, warnings, bans, and moderate posts.</p>
                    </div>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full max-w-md grid-cols-2 mb-8 bg-white/60 dark:bg-slate-900/60 p-1 border border-slate-200 dark:border-slate-800 backdrop-blur-md rounded-xl">
                        <TabsTrigger value="users" className="rounded-lg data-[state=active]:bg-rose-800 data-[state=active]:text-white transition-all shadow-sm">Manage Users</TabsTrigger>
                        <TabsTrigger value="posts" className="rounded-lg data-[state=active]:bg-rose-800 data-[state=active]:text-white transition-all shadow-sm">Manage Posts</TabsTrigger>
                    </TabsList>

                    <TabsContent value="users">
                        <Card className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-lg border-slate-200 dark:border-slate-800">
                            <CardHeader>
                                <CardTitle>User Directory</CardTitle>
                                <CardDescription>View all registered users and manage their access.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                                            <tr>
                                                <th className="px-6 py-4">User</th>
                                                <th className="px-6 py-4">Role</th>
                                                <th className="px-6 py-4">Status</th>
                                                <th className="px-6 py-4">Warnings</th>
                                                <th className="px-6 py-4 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                            {users.map((user) => (
                                                <tr key={user.userId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                                            {user.banned && <ShieldBan className="h-4 w-4 text-red-500" />}
                                                            {user.username}
                                                        </div>
                                                        <div className="text-slate-500 text-xs">{user.email}</div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <Badge variant="outline" className={user.role === 'ADMIN' ? 'border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400' : 'bg-slate-100 dark:bg-slate-800'}>
                                                            {user.role}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {user.banned ? (
                                                            <Badge variant="destructive" className="bg-red-100 text-red-800 hover:bg-red-100 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800">Banned</Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800">Active</Badge>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className={`font-bold ${user.warningMarks > 0 ? 'text-amber-600' : 'text-slate-500'}`}>
                                                                {user.warningMarks}
                                                            </span>
                                                            <span className="text-xs text-slate-500">strikes</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-right space-x-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleWarnUser(user.userId, user.warningMarks)}
                                                            disabled={user.role === 'ADMIN'}
                                                            className="border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-400 dark:hover:bg-amber-900/30"
                                                        >
                                                            Warn
                                                        </Button>
                                                        <Button
                                                            variant={user.banned ? "secondary" : "destructive"}
                                                            size="sm"
                                                            onClick={() => handleToggleBan(user.userId, user.banned)}
                                                            disabled={user.role === 'ADMIN'}
                                                            className={user.banned ? "bg-slate-200 text-slate-800 hover:bg-slate-300" : ""}
                                                        >
                                                            {user.banned ? "Unban" : "Ban"}
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="posts">
                        <Card className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-lg border-slate-200 dark:border-slate-800">
                            <CardHeader>
                                <CardTitle>Content Moderation</CardTitle>
                                <CardDescription>Delete inappropriate or spam posts permanently.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {items.map((item) => (
                                        <Card key={item.id} className="flex flex-col h-full border-slate-200 dark:border-slate-800 shadow-sm bg-white/50 dark:bg-slate-900/50">
                                            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-800/20">
                                                <div className="flex justify-between items-start gap-4">
                                                    <CardTitle className="text-lg line-clamp-1">{item.title}</CardTitle>
                                                    <Badge variant="outline" className={item.status === 'LOST' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}>
                                                        {item.status}
                                                    </Badge>
                                                </div>
                                                <div className="flex justify-between items-center mt-2">
                                                    <CardDescription className="text-xs uppercase font-semibold">{item.category}</CardDescription>
                                                    <span className="text-xs text-slate-500">By: {item.reporterName}</span>
                                                </div>
                                            </CardHeader>
                                            <CardContent className="flex-1 py-4">
                                                {item.imagePath ? (
                                                    <div className="w-full h-32 mb-4 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                                                        <img src={item.imagePath} alt={item.title} className="w-full h-full object-cover" />
                                                    </div>
                                                ) : (
                                                    <div className="w-full h-32 mb-4 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                                                        <div className="text-center">
                                                            <svg className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                            </svg>
                                                            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">No image</span>
                                                        </div>
                                                    </div>
                                                )}
                                                <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{item.description}</p>
                                            </CardContent>
                                            <CardFooter className="pt-0 pb-4 px-4 flex gap-2">
                                                <Link href={`/items/${item.id}`} className="flex-1">
                                                    <Button variant="outline" className="w-full text-xs h-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">View</Button>
                                                </Link>
                                                <Button
                                                    variant="destructive"
                                                    className="flex-[1.5] text-xs h-9 bg-red-600 hover:bg-red-700 shadow-sm"
                                                    onClick={() => handleDeleteItem(item.id)}
                                                >
                                                    <Trash2 className="h-4 w-4 mr-1" /> Delete
                                                </Button>
                                            </CardFooter>
                                        </Card>
                                    ))}
                                    {items.length === 0 && (
                                        <div className="col-span-full py-20 text-center text-slate-500 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                                            No posts available to moderate.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
