"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

function ClaimFormContent() {
    const searchParams = useSearchParams();
    const itemId = searchParams.get("itemId");

    const [claimantId, setClaimantId] = useState<number | null>(null);
    const [proofDescription, setProofDescription] = useState("");
    const [proofImagePath, setProofImagePath] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        const fetchMe = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }
            try {
                const res = await fetch("http://localhost:8080/api/users/me", {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setClaimantId(data.userId);
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchMe();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);

        if (!itemId) {
            setError("No item specified.");
            return;
        }

        if (!claimantId) {
            setError("Loading user identity. Please wait...");
            return;
        }

        setIsSubmitting(true);
        const token = localStorage.getItem("token");

        const payload = {
            itemId: parseInt(itemId),
            claimantId,
            proofDescription,
            proofImagePath
        };

        try {
            const response = await fetch("http://localhost:8080/api/claims", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                setSuccessMsg("Claim filed successfully! The reporter will be notified.");
                setTimeout(() => router.push("/profile"), 1500);
            } else {
                const errorData = await response.json();
                setError(`Error: ${errorData.message || "Failed to file claim."}`);
            }
        } catch (error) {
            console.error(error);
            setError("An error occurred connecting to the backend.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!itemId) {
        return (
            <div className="flex flex-col justify-center items-center h-[50vh]">
                <h2 className="text-xl font-bold mb-4">Invalid Claim Request</h2>
                <Link href="/items"><Button variant="outline">Back to Catalog</Button></Link>
            </div>
        );
    }

    return (
        <Card className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-xl border-slate-200 dark:border-slate-800">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-6 mb-6">
                <CardTitle className="text-3xl font-extrabold text-slate-900 dark:text-white">File a Claim</CardTitle>
                <CardDescription>
                    Provide proof of ownership for Item #{itemId}. The original reporter will manually verify this information.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {error && <div className="mb-4 text-red-500 font-medium">{error}</div>}
                {successMsg && <div className="mb-4 text-emerald-500 font-medium">{successMsg}</div>}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Proof Description</label>
                        <textarea
                            required
                            className="flex min-h-[120px] w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent shadow-sm resize-none"
                            value={proofDescription}
                            onChange={(e) => setProofDescription(e.target.value)}
                            placeholder="Describe any unique features, serial numbers, passwords, or contents that only the true owner would know..."
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Proof Image URL (Optional)</label>
                        <input
                            type="url"
                            className="flex h-12 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent shadow-sm"
                            value={proofImagePath}
                            onChange={(e) => setProofImagePath(e.target.value)}
                            placeholder="https://example.com/receipt.jpg"
                        />
                        <p className="text-xs text-slate-500 mt-1">Provide a link to a receipt, selfie with the item, or previous photo of ownership.</p>
                    </div>

                    <Button type="submit" disabled={isSubmitting || !claimantId} className="w-full bg-rose-900 hover:bg-rose-950 text-white h-12 text-lg mt-8 shadow-md">
                        {isSubmitting ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Submitting...</> : "Submit Claim"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

export default function FileClaimPage() {
    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 relative py-8 px-4 overflow-hidden">
            <div className="container mx-auto max-w-2xl relative z-10">
                <Link href="/items" className="inline-flex items-center text-sm font-medium text-rose-800 hover:text-rose-900 mb-6 bg-white/50 dark:bg-slate-900/50 px-3 py-1.5 rounded-full backdrop-blur-sm border border-rose-100 dark:border-rose-900/30 transition-colors">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Catalog
                </Link>

                <Suspense fallback={
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="h-10 w-10 animate-spin text-rose-800" />
                    </div>
                }>
                    <ClaimFormContent />
                </Suspense>
            </div>
        </div>
    );
}
