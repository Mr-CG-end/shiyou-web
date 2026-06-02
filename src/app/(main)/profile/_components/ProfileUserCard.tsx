'use client';

import { Calendar, ChevronRight, Heart, MapPin, PenLine, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { appCopy } from '@/content/copy';
import { getProfile } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; user: ProfileUser };

function ProfileUserCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="relative z-30 mx-4 -mt-16 rounded-3xl bg-white p-5 shadow-sy-sm"
    >
      <div className="flex animate-pulse items-center gap-4">
        <div className="size-20 shrink-0 rounded-full bg-sy-border" />
        <div className="flex flex-1 flex-col gap-3">
          <div className="h-5 w-24 rounded-sy-full bg-sy-border" />
          <div className="h-3 w-36 rounded-sy-full bg-sy-border" />
          <div className="h-3 w-full rounded-sy-full bg-sy-border" />
        </div>
      </div>
      <div className="mt-6 h-[72px] animate-pulse rounded-2xl bg-sy-primary/5" />
    </div>
  );
}

export function ProfileUserCard() {
  const copy = appCopy.profilePage;
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await getProfile();
    if (!mountedRef.current) {
      return;
    }
    setState(result.ok ? { status: 'ready', user: result.data } : { status: 'error' });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  if (state.status === 'loading') {
    return <ProfileUserCardSkeleton />;
  }

  if (state.status === 'error') {
    return (
      <div className="relative z-30 mx-4 -mt-16 flex flex-col items-center justify-center gap-3 rounded-3xl bg-white p-6 text-center shadow-sy-sm">
        <p className="text-sm text-sy-text-secondary">{copy.states.error}</p>
        <button
          className="inline-flex h-8 items-center rounded-sy-full bg-sy-primary px-5 text-xs font-medium text-sy-primary-foreground transition-colors hover:bg-sy-primary-hover active:scale-95"
          onClick={() => {
            void load();
          }}
          type="button"
        >
          {copy.states.retry}
        </button>
      </div>
    );
  }

  const { user } = state;

  return (
    <div className="relative z-30 mx-4 -mt-16 rounded-3xl bg-white p-5 shadow-sy-sm">
      <Link
        aria-label={copy.subpages.edit}
        className="flex items-center gap-4 active:opacity-75"
        href="/profile/edit"
      >
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm">
          {user.avatar ? (
            <Image
              alt={user.nickname}
              className="object-cover"
              fill
              sizes="80px"
              src={user.avatar}
              priority
            />
          ) : (
            <div className="size-full bg-sy-border" />
          )}
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <div className="flex items-center justify-between">
            <h2 className="text-sy-title truncate pr-2 text-xl font-bold">{user.nickname}</h2>
            <ChevronRight className="size-5 shrink-0 text-sy-text/40" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sy-text/60">
            {user.city ? (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" />
                {user.city}
              </span>
            ) : null}
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" />
              {user.joinDate}
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs text-sy-text/80">{user.bio || copy.bioEmpty}</p>
        </div>
      </Link>

      <div className="mt-6 flex items-center justify-around rounded-2xl bg-sy-primary/5 py-4">
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <PenLine className="size-4 text-sy-primary/80" />
            {copy.stats.reviews}
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.reviewsCount}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <Heart className="size-4 text-sy-primary/80" />
            {copy.stats.likesReceived}
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.likesReceived}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <ThumbsUp className="size-4 text-sy-primary/80" />
            {copy.stats.likesGiven}
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.likesGiven}</div>
        </div>
      </div>
    </div>
  );
}
