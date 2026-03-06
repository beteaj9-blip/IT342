"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, MessageCircle, ArrowRight, Inbox, Package } from "lucide-react";
import Link from "next/link";

interface Conversation {
    userId: number;
    username: string;
    avatarUrl?: string;
    lastMessage: string;
    lastMessageAt: string;
    lastMessageSenderId: number;
    itemId: number;
    itemTitle: string;
    itemStatus: string;
}

export default function MessagesPage() {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState<number | null>(null);
    const router = useRouter();

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }

            try {
                const userRes = await fetch("http://localhost:8080/api/users/me", {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (!userRes.ok) throw new Error("Not logged in");
                const userData = await userRes.json();
                setCurrentUserId(userData.userId);

                const convRes = await fetch("http://localhost:8080/api/messages/conversations", {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (convRes.ok) {
                    setConversations(await convRes.json());
                }
            } catch (err: any) {
                console.error(err);
                if (err.message === "Not logged in") router.push("/login");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [router]);

    if (isLoading) {
        return (
            <div className="flex justify-center flex-col items-center h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
                <Loader2 className="h-10 w-10 animate-spin text-rose-800 mb-4" />
                <p className="text-slate-500 font-medium animate-pulse">Loading conversations...</p>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 px-4 py-8 relative overflow-hidden">
            <div className="container mx-auto px-4 py-8 relative z-10 h-full flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                        <Inbox className="h-7 w-7 text-amber-700 dark:text-amber-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Messages</h1>
                        <p className="text-sm text-slate-500">Your conversations about items</p>
                    </div>
                </div>

                {conversations.length === 0 ? (
                    <Card className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-xl border-slate-200 dark:border-slate-800">
                        <CardContent className="flex flex-col items-center justify-center py-16">
                            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full mb-4">
                                <MessageCircle className="h-10 w-10 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-1">No messages yet</h3>
                            <p className="text-slate-500 text-sm text-center max-w-xs">
                                When someone messages you about an item, or you message someone, conversations will appear here.
                            </p>
                            <Link href="/items" className="mt-4">
                                <Button variant="outline">Browse Items</Button>
                            </Link>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-3">
                        {conversations.map((conv, index) => {
                            const isLastFromMe = conv.lastMessageSenderId === currentUserId;
                            const timeAgo = formatTimeAgo(conv.lastMessageAt);

                            return (
                                <Link key={`${conv.userId}-${conv.itemId}-${index}`} href={`/chat/${conv.userId}?itemId=${conv.itemId}`}>
                                    <Card className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-sm hover:shadow-lg border-slate-200 dark:border-slate-800 transition-all duration-200 cursor-pointer hover:border-amber-300 dark:hover:border-amber-700 group mb-3">
                                        <CardContent className="flex items-center gap-4 p-4">
                                            {/* Avatar */}
                                            <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-rose-800 to-amber-500 p-0.5 shadow-sm shrink-0">
                                                <div className="h-full w-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                                                    {conv.avatarUrl ? (
                                                        <img src={conv.avatarUrl} alt={conv.username} className="object-cover w-full h-full" />
                                                    ) : (
                                                        <span className="text-lg font-bold text-rose-800 dark:text-rose-400 uppercase">
                                                            {conv.username.charAt(0)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Content */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-0.5">
                                                    <span className="font-bold text-slate-900 dark:text-white capitalize">{conv.username}</span>
                                                    <span className="text-[11px] text-slate-400 shrink-0 ml-2">{timeAgo}</span>
                                                </div>
                                                {/* Item context */}
                                                {conv.itemTitle && (
                                                    <div className="flex items-center gap-1.5 mb-1">
                                                        <Package className="h-3 w-3 text-slate-400 shrink-0" />
                                                        <span className="text-xs text-slate-500 truncate">{conv.itemTitle}</span>
                                                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${conv.itemStatus === "LOST" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                                                            }`}>{conv.itemStatus}</span>
                                                    </div>
                                                )}
                                                <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                                    {isLastFromMe && <span className="text-slate-400">You: </span>}
                                                    {conv.lastMessage}
                                                </p>
                                            </div>

                                            {/* Arrow */}
                                            <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-amber-500 transition-colors shrink-0" />
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

function formatTimeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
}
