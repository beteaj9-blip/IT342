"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Send, MessageSquare, ArrowLeft, Package } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export default function PrivateChatPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const otherUserId = params.userId as string;
    const itemId = searchParams.get("itemId");
    const router = useRouter();

    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState("");
    const [user, setUser] = useState<any>(null);
    const [otherUser, setOtherUser] = useState<any>(null);
    const [itemInfo, setItemInfo] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSelfChat, setIsSelfChat] = useState(false);
    const [noItemId, setNoItemId] = useState(false);

    const stompClientRef = useRef<Client | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        const initChat = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }

            if (!itemId) {
                setNoItemId(true);
                setIsLoading(false);
                return;
            }

            try {
                // 1. Fetch current user identity
                const userRes = await fetch("http://localhost:8080/api/users/me", {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (!userRes.ok) throw new Error("Not logged in");
                const userData = await userRes.json();
                setUser(userData);

                // Prevent chatting with self
                if (userData.userId.toString() === otherUserId) {
                    setIsSelfChat(true);
                    setIsLoading(false);
                    return;
                }

                // 2. Fetch other user details
                const otherUserRes = await fetch(`http://localhost:8080/api/users/${otherUserId}`, {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (otherUserRes.ok) {
                    setOtherUser(await otherUserRes.json());
                } else {
                    setOtherUser({ username: "Recipient", userId: parseInt(otherUserId) });
                }

                // 3. Fetch item info
                const itemRes = await fetch(`http://localhost:8080/api/items/${itemId}`);
                if (itemRes.ok) {
                    setItemInfo(await itemRes.json());
                }

                // 4. Fetch private chat history (scoped by item)
                const histRes = await fetch(`http://localhost:8080/api/messages/private/${otherUserId}?itemId=${itemId}`, {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (histRes.ok) {
                    setMessages(await histRes.json());
                }

                // 5. Connect STOMP WebSocket
                const socket = new SockJS("http://localhost:8080/api/ws");
                const stompClient = new Client({
                    webSocketFactory: () => socket as any,
                    connectHeaders: {
                        Authorization: `Bearer ${token}`
                    },
                    onConnect: () => {
                        setIsConnected(true);
                        setIsLoading(false);

                        stompClient.subscribe("/user/queue/messages", (message) => {
                            const newMsg = JSON.parse(message.body);

                            // Only append if it belongs to this conversation (same user + same item)
                            const isRightUser = newMsg.senderId.toString() === otherUserId || newMsg.receiverId?.toString() === otherUserId;
                            const isRightItem = newMsg.itemId?.toString() === itemId;
                            if (isRightUser && isRightItem) {
                                setMessages((prev) => {
                                    if (newMsg.id && prev.some((m: any) => m.id === newMsg.id)) return prev;
                                    return [...prev, newMsg];
                                });
                            }
                        });
                    },
                    onStompError: (frame) => {
                        console.error("Broker err: " + frame.headers["message"]);
                        setIsConnected(false);
                        toast.error("Lost connection");
                    },
                    onWebSocketClose: () => {
                        setIsConnected(false);
                    }
                });

                stompClient.activate();
                stompClientRef.current = stompClient;

            } catch (err: any) {
                console.error(err);
                if (err.message === "Not logged in") router.push("/login");
            }
        };

        if (otherUserId) {
            initChat();
        }

        return () => {
            if (stompClientRef.current) {
                stompClientRef.current.deactivate();
            }
        };
    }, [otherUserId, itemId, router]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !stompClientRef.current || !isConnected || !itemId) return;

        const chatMessage = {
            senderId: user.userId,
            receiverId: parseInt(otherUserId),
            itemId: parseInt(itemId),
            content: input.trim()
        };

        stompClientRef.current.publish({
            destination: "/app/chat.private",
            body: JSON.stringify(chatMessage),
        });

        setInput("");
    };

    if (noItemId) {
        return (
            <div className="flex flex-col justify-center items-center h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 gap-4">
                <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-full">
                    <MessageSquare className="h-12 w-12 text-red-500" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">No item specified</h2>
                <p className="text-slate-500 max-w-sm text-center">Please start a conversation from an item&apos;s detail page.</p>
                <Link href="/items"><Button variant="outline" className="mt-2">Browse Items</Button></Link>
            </div>
        );
    }

    if (isSelfChat) {
        return (
            <div className="flex flex-col justify-center items-center h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 gap-4">
                <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-full">
                    <MessageSquare className="h-12 w-12 text-amber-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">This is your own item</h2>
                <p className="text-slate-500 max-w-sm text-center">You can&apos;t message yourself. Other users will be able to message you about this item.</p>
                <Link href="/items"><Button variant="outline" className="mt-2">Back to Catalog</Button></Link>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex justify-center flex-col items-center h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
                <Loader2 className="h-10 w-10 animate-spin text-rose-800 mb-4" />
                <p className="text-slate-500 font-medium animate-pulse">Establishing Secure Connection...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 px-4 py-6 overflow-hidden max-w-4xl mx-auto">
            <Link href="/messages" className="inline-flex items-center text-sm font-medium text-rose-800 hover:text-rose-900 mb-4 bg-white/50 dark:bg-slate-900/50 self-start px-3 py-1.5 rounded-full backdrop-blur-sm border border-rose-100 dark:border-rose-900/30 transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Messages
            </Link>

            <Card className="flex flex-col flex-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-xl border-slate-200 dark:border-slate-800 shrink-0 overflow-hidden">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 py-4 shrink-0">
                    <div className="flex items-center gap-3">
                        {/* Other user avatar */}
                        <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-rose-800 to-amber-500 p-0.5 flex-shrink-0">
                            <div className="h-full w-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                                {otherUser?.avatarUrl ? (
                                    <img src={otherUser.avatarUrl} alt={otherUser.username} className="object-cover w-full h-full" />
                                ) : (
                                    <span className="text-sm font-bold text-rose-800">{otherUser?.username?.[0]?.toUpperCase()}</span>
                                )}
                            </div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <CardTitle className="text-xl font-bold flex items-center gap-2">
                                Chat with {otherUser?.username}
                                <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" : "bg-red-500"}`}></span>
                            </CardTitle>
                            {itemInfo && (
                                <CardDescription className="flex items-center gap-1.5 mt-0.5">
                                    <Package className="h-3.5 w-3.5" />
                                    Re: <span className="font-medium">{itemInfo.title}</span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${itemInfo.status === "LOST" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                                        }`}>{itemInfo.status}</span>
                                </CardDescription>
                            )}
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
                    {messages.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-slate-400 italic">
                            Say hello to start the conversation!
                        </div>
                    ) : (
                        messages.map((msg, index) => {
                            const isMe = msg.senderId === user?.userId;
                            const senderAvatar = isMe ? user?.avatarUrl : otherUser?.avatarUrl;
                            const senderName = isMe ? user?.username : otherUser?.username;
                            return (
                                <div key={msg.id || index} className={`flex gap-2 ${isMe ? "flex-row-reverse" : "flex-row"} items-end`}>
                                    {/* Avatar */}
                                    <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-rose-800 to-amber-500 p-0.5 flex-shrink-0 self-end mb-5">
                                        <div className="h-full w-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                                            {senderAvatar ? (
                                                <img src={senderAvatar} alt={senderName} className="object-cover w-full h-full" />
                                            ) : (
                                                <span className="text-xs font-bold text-rose-800">{senderName?.[0]?.toUpperCase()}</span>
                                            )}
                                        </div>
                                    </div>
                                    <div className={`flex flex-col ${isMe ? "items-end" : "items-start"} max-w-[70%]`}>
                                        <div className={`px-4 py-2.5 rounded-2xl break-words shadow-sm ${isMe
                                            ? "bg-rose-800 text-white rounded-br-sm"
                                            : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm border border-slate-200 dark:border-slate-700"
                                            }`}>
                                            {msg.content}
                                        </div>
                                        <div className="text-[10px] text-slate-400 mt-1 px-1">
                                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </CardContent>

                <CardFooter className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0">
                    <form onSubmit={sendMessage} className="flex w-full gap-2 relative">
                        <input
                            type="text"
                            placeholder="Type a message..."
                            className="flex-1 h-12 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-6 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all shadow-sm pr-14"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={!isConnected}
                        />
                        <Button
                            type="submit"
                            disabled={!isConnected || !input.trim()}
                            size="icon"
                            className="absolute right-1 top-1 h-10 w-10 rounded-full bg-amber-600 hover:bg-amber-700 text-white shadow-sm disabled:opacity-50"
                        >
                            <Send className="h-5 w-5" />
                        </Button>
                    </form>
                </CardFooter>
            </Card>
        </div>
    );
}
