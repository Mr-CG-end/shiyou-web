'use client';

import { Calendar, ChevronRight, Heart, MapPin, PenLine, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getProfileOverview } from '@/libs/api/profile';
import type { ProfileUser } from '@/types/profile';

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
  const [user, setUser] = useState<ProfileUser | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await getProfileOverview();
        if (active) {
          setUser(data.user);
        }
      } catch {
        // 模拟接口异常时保持骨架态，避免展示过期 fixture。
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  if (!user) {
    return <ProfileUserCardSkeleton />;
  }

  return (
    <div className="relative z-30 mx-4 -mt-16 rounded-3xl bg-white p-5 shadow-sy-sm">
      <Link aria-label="编辑资料" className="flex items-center gap-4" href="/profile/edit">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm">
          <Image alt={user.nickname} className="object-cover" fill sizes="80px" src={user.avatar} />
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <div className="flex items-center justify-between">
            <h2 className="text-sy-title text-xl font-bold">{user.nickname}</h2>
            <ChevronRight className="size-5 text-sy-text/40" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sy-text/60">
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" />
              {user.city}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" />
              {user.joinDate}
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs text-sy-text/80">{user.bio}</p>
        </div>
      </Link>

      <div className="mt-6 flex items-center justify-around rounded-2xl bg-sy-primary/5 py-4">
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <PenLine className="size-4 text-sy-primary/80" />
            我的评价
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.reviewsCount}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <Heart className="size-4 text-sy-primary/80" />
            获赞
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.likesReceived}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <ThumbsUp className="size-4 text-sy-primary/80" />
            我的点赞
          </div>
          <div className="text-sy-title text-xl font-semibold">{user.likesGiven}</div>
        </div>
      </div>
    </div>
  );
}
