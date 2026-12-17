import React from "react";
import { Clock, BookCheck, BookOpen } from "lucide-react";
import { summarize, formatDuration } from "@/lib/readingStats";

const Stat = ({ icon: Icon, value, label }) => (
  <div className="flex-1 min-w-[140px] px-6 py-5 text-center border-r border-amber-100/10 last:border-r-0">
    <Icon className="w-4 h-4 mx-auto mb-3 text-amber-300/60" />
    <p className="font-heading text-3xl text-amber-50 leading-none mb-2">{value}</p>
    <p className="text-[10px] uppercase tracking-[0.25em] text-amber-200/40">{label}</p>
  </div>
);

export default function ReadingDashboard({ books }) {
  const { seconds, completed, started } = summarize(books);

  return (
    <div className="mb-12 rounded-sm border border-amber-100/10 bg-[#1a140d]/60 backdrop-blur-sm flex flex-wrap divide-amber-100/10">
      <Stat icon={Clock} value={formatDuration(seconds)} label="Time Reading" />
      <Stat icon={BookCheck} value={completed} label="Books Finished" />
      <Stat icon={BookOpen} value={started} label="In Progress" />
    </div>
  );
}