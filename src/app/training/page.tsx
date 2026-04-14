"use client";

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Loader2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

type FeedbackEntry = {
    id: number;
    section: string;
    content: string;
    company_name: string;
    rating: string;
    created_at: string;
};

const SECTION_LABELS: Record<string, string> = {
    overview: 'Partnership Overview',
    strategy: 'Approach Strategy',
    gtmStrategy: 'GTM Strategy',
};

const SECTION_COLORS: Record<string, string> = {
    overview: 'bg-violet-100 text-violet-700 border-violet-200',
    strategy: 'bg-blue-100 text-blue-700 border-blue-200',
    gtmStrategy: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

export default function TrainingPage() {
    const [entries, setEntries] = useState<FeedbackEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [filterSection, setFilterSection] = useState<string>('all');

    useEffect(() => {
        async function fetchFeedback() {
            try {
                const res = await fetch('/api/feedback?rating=good');
                const data = await res.json();
                if (data.success) setEntries(data.feedback);
            } catch (err) {
                console.error('Failed to fetch feedback:', err);
            } finally {
                setLoading(false);
            }
        }
        fetchFeedback();
    }, []);

    async function handleDelete(id: number) {
        if (!confirm('Remove this example from training data?')) return;
        setDeletingId(id);
        try {
            const res = await fetch(`/api/feedback?id=${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) setEntries(prev => prev.filter(e => e.id !== id));
        } catch (err) {
            console.error('Delete failed:', err);
        } finally {
            setDeletingId(null);
        }
    }

    const sections = ['all', ...Array.from(new Set(entries.map(e => e.section)))];
    const filtered = filterSection === 'all' ? entries : entries.filter(e => e.section === filterSection);

    return (
        <div className="max-w-4xl mx-auto py-10 px-6 w-full">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-10 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-zinc-900 mb-1">Training</h1>
                    <p className="text-zinc-500 text-sm">
                        Content you rated as good is stored here and used to improve future AI generations.
                        {entries.length > 0 && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                                {entries.length} example{entries.length !== 1 ? 's' : ''}
                            </span>
                        )}
                    </p>
                </div>
                <Link
                    href="/"
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-black/10 text-zinc-700 text-sm font-medium transition-all shadow-sm shrink-0"
                >
                    Research New Partner <ArrowRight className="w-4 h-4" />
                </Link>
            </div>

            {/* Filter tabs */}
            {!loading && entries.length > 0 && (
                <div className="flex gap-2 mb-6 flex-wrap">
                    {sections.map(sec => (
                        <button
                            key={sec}
                            onClick={() => setFilterSection(sec)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                filterSection === sec
                                    ? 'bg-violet-600 text-white border-violet-600'
                                    : 'bg-white text-zinc-600 border-black/10 hover:border-violet-300 hover:text-violet-600'
                            }`}
                        >
                            {sec === 'all' ? 'All Sections' : SECTION_LABELS[sec] || sec}
                        </button>
                    ))}
                </div>
            )}

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center py-24">
                    <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
                </div>
            ) : entries.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-black/20 shadow-sm">
                    <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-zinc-900 mb-2">No training data yet</h3>
                    <p className="text-zinc-500 text-sm max-w-sm mx-auto">
                        When you research a partner and rate sections as "Good", those examples are saved here and used to improve future responses.
                    </p>
                    <Link href="/" className="mt-6 inline-flex items-center gap-2 btn-primary px-5 py-2.5 rounded-xl font-medium">
                        Start Researching <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">
                    No entries for this section yet.
                </div>
            ) : (
                <div className="space-y-4">
                    <AnimatePresence>
                        {filtered.map((entry, index) => (
                            <motion.div
                                key={entry.id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -20, height: 0 }}
                                transition={{ delay: index * 0.04 }}
                                className="bg-white rounded-2xl border border-black/8 shadow-sm p-6 flex gap-4 group"
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${SECTION_COLORS[entry.section] || 'bg-zinc-100 text-zinc-600 border-zinc-200'}`}>
                                            {SECTION_LABELS[entry.section] || entry.section}
                                        </span>
                                        {entry.company_name && (
                                            <span className="text-xs text-zinc-400 font-medium">
                                                · {entry.company_name}
                                            </span>
                                        )}
                                        <span className="text-xs text-zinc-400 ml-auto">
                                            {new Date(entry.created_at).toLocaleDateString(undefined, {
                                                month: 'short', day: 'numeric', year: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                    <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-wrap">
                                        {entry.content.replace(/^[-*•]\s*/gm, '')}
                                    </p>
                                </div>
                                <button
                                    onClick={() => handleDelete(entry.id)}
                                    disabled={deletingId === entry.id}
                                    title="Remove from training"
                                    className="shrink-0 self-start p-2 rounded-lg text-zinc-300 hover:text-red-400 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                                >
                                    {deletingId === entry.id
                                        ? <Loader2 className="w-4 h-4 animate-spin" />
                                        : <Trash2 className="w-4 h-4" />
                                    }
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
}
