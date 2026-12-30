'use client';

import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { MessageSquare, Send } from 'lucide-react';
import { db } from '../lib/db';
import type { Role } from '../lib/types';

export default function CommentsPanel({
  patientId,
  role,
  authorName,
  title = 'Additional Comments / Clinical Notes',
}: {
  patientId: string;
  role: Role;
  authorName: string;
  title?: string;
}) {
  const [text, setText] = useState('');

  const comments = useLiveQuery(
    () =>
      patientId
        ? db.comments.where('patientId').equals(patientId).reverse().sortBy('createdAt')
        : Promise.resolve([]),
    [patientId],
    []
  );

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !patientId) return;
    await db.comments.add({
      id: `cmt-${Date.now()}`,
      patientId,
      role,
      authorName,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
    setText('');
  }

  return (
    <section className="bg-surface border border-outline rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex items-center gap-2 text-xs font-bold">
        <MessageSquare className="w-4 h-4 text-primary" />
        {title} ({comments.length})
      </div>

      <div className="p-4 space-y-3">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            placeholder="Add any extra observation, handover note, or comment..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="flex-1 h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-xs"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-primary text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Post
          </button>
        </form>

        <div className="divide-y divide-outline">
          {comments.map((c) => (
            <div key={c.id} className="py-2.5 text-xs space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {c.authorName}{' '}
                  <span className="text-[10px] font-bold text-primary bg-primary-tint px-1.5 py-0.5 rounded ml-1">
                    {c.role}
                  </span>
                </span>
                <span className="text-on-surface-muted font-mono text-[10px]">
                  {new Date(c.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-on-surface">{c.text}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-xs text-on-surface-muted text-center py-3">
              No comments yet.
            </p>
          )}
        </div>
      </div>
    </section>git mv src/app/components/Commentspanel.tsx src/app/components/CommentsPanel.tsx
  );
}