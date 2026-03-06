"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Send, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export default function GlobalChatPage() {
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState("");
    const [user, setUser] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const stompClientRef = useRef<Client | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll inside chat box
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

            try {
                // 1. Fetch user identity
                const userRes = await fetch("http://localhost:8080/api/users/me", {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (!userRes.ok) throw new Error("Not logged in");
                const userData = await userRes.json();
                setUser(userData);

                // 2. Fetch history
                const histRes = await fetch("http://localhost:8080/api/messages/global", {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (histRes.ok) {
                    const history = await histRes.json();
                    setMessages(history);
                }

                // 3. Connect STOMP WebSocket
                const socket = new SockJS("http://localhost:8080/api/ws");
                const stompClient = new Client({
                    webSocketFactory: () => socket as any,
                    connectHeaders: {
                        Authorization: `Bearer ${token}`
                    },
                    onConnect: () => {
                        setIsConnected(true);
                        setIsLoading(false);

                        // Subscribe to the global topic
                        stompClient.subscribe("/topic/global", (message) => {
                            const newMsg = JSON.parse(message.body);
                            setMessages((prev) => {
                                // Deduplicate by message ID to prevent React Strict Mode doubles
                                if (newMsg.id && prev.some((m: any) => m.id === newMsg.id)) return prev;
                                return [...prev, newMsg];
                            });
                        });
                    },
                    onStompError: (frame) => {
                        console.error("Broker reported error: " + frame.headers["message"]);
                        setIsConnected(false);
                        toast.error("Lost connection to chat server.");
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

        initChat();

        return () => {
            if (stompClientRef.current) {
                stompClientRef.current.deactivate();
            }
        };
    }, []);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !stompClientRef.current || !isConnected) return;

        const chatMessage = {
            senderId: user.userId,
            content: input.trim()
        };

        stompClientRef.current.publish({
            destination: "/app/chat.global",
            body: JSON.stringify(chatMessage),
        });

        setInput("");
    };

    if (isLoading) {
        return (
            <div className="flex justify-center flex-col items-center h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
                <Loader2 className="h-10 w-10 animate-spin text-rose-800 mb-4" />
                <p className="text-slate-500 font-medium animate-pulse">Connecting to Global Feed...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 px-4 py-6 overflow-hidden max-w-4xl mx-auto">
            <Card className="flex flex-col flex-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-xl border-slate-200 dark:border-slate-800 h-full overflow-hidden">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 py-4 flex flex-row items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-100 dark:bg-rose-900/30 rounded-full">
                            <MessageCircle className="h-6 w-6 text-rose-800 dark:text-rose-400" />
                        </div>
                        <div>
                            <CardTitle className="text-xl font-bold flex items-center gap-2">
                                Global Chat Room
                                <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" : "bg-red-500"}`}></span>
                            </CardTitle>
                            <CardDescription>Talk about lost and found items in real-time</CardDescription>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
                    {messages.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-slate-400 italic">
                            No messages yet. Say hello!
                        </div>
                    ) : (
                        messages.map((msg, index) => {
                            const isMe = msg.senderId === user?.userId;
                            return (
                                <div key={msg.id || index} className={`flex gap-2 ${isMe ? "flex-row-reverse" : "flex-row"} items-end`}>
                                    {/* Avatar */}
                                    {!isMe && (
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-rose-800 to-amber-500 p-0.5 flex-shrink-0 self-end mb-5">
                                            <div className="h-full w-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                                                {msg.senderAvatar ? (
                                                    <img src={msg.senderAvatar} alt={msg.senderName} className="object-cover w-full h-full" />
                                                ) : (
                                                    <span className="text-xs font-bold text-rose-800">{msg.senderName?.[0]?.toUpperCase()}</span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    <div className={`flex flex-col ${isMe ? "items-end" : "items-start"} max-w-[70%]`}>
                                        {!isMe && (
                                            <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1 px-1">
                                                <span className="font-medium">{msg.senderName}</span>
                                                {msg.senderWarningMarks > 0 && (
                                                    <span className="flex items-center gap-0.5 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 px-1 py-0.5 rounded text-[10px] font-bold border border-amber-200 dark:border-amber-700/50">
                                                        ⚠ {msg.senderWarningMarks}
                                                    </span>
                                                )}
                                            </div>
                                        )}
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
                            className="flex-1 h-12 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-6 py-2 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500 transition-all shadow-sm pr-14"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={!isConnected}
                        />
                        <Button
                            type="submit"
                            disabled={!isConnected || !input.trim()}
                            size="icon"
                            className="absolute right-1 top-1 h-10 w-10 rounded-full bg-rose-800 hover:bg-rose-900 text-white shadow-sm disabled:opacity-50"
                        >
                            <Send className="h-5 w-5" />
                        </Button>
                    </form>
                </CardFooter>
            </Card>
        </div>
    );
}
