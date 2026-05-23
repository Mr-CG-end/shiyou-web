import { MapPin, Calendar, ChevronRight, PenLine, Heart, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { profileMockUser } from '@/content/mock/profile';

export function ProfileUserCard() {
  return (
    <div className="relative z-30 mx-4 -mt-16 rounded-3xl bg-white p-5 shadow-sy-sm">
      <Link aria-label="编辑资料" className="flex items-center gap-4" href="/profile/edit">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-4 border-white bg-sy-bg shadow-sy-sm">
          <Image
            alt={profileMockUser.nickname}
            className="object-cover"
            fill
            sizes="80px"
            src={profileMockUser.avatar}
          />
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <div className="flex items-center justify-between">
            <h2 className="text-sy-title text-xl font-bold">{profileMockUser.nickname}</h2>
            <ChevronRight className="size-5 text-sy-text/40" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sy-text/60">
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" />
              {profileMockUser.city}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" />
              {profileMockUser.joinDate}
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs text-sy-text/80">{profileMockUser.bio}</p>
        </div>
      </Link>

      <div className="mt-6 flex items-center justify-around rounded-2xl bg-sy-primary/5 py-4">
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <PenLine className="size-4 text-sy-primary/80" />
            我的评价
          </div>
          <div className="text-sy-title text-xl font-semibold">{profileMockUser.reviewsCount}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <Heart className="size-4 text-sy-primary/80" />
            获赞
          </div>
          <div className="text-sy-title text-xl font-semibold">{profileMockUser.likesReceived}</div>
        </div>
        <div className="h-8 w-px bg-sy-primary/10" />
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-xs text-sy-text/70">
            <ThumbsUp className="size-4 text-sy-primary/80" />
            我的点赞
          </div>
          <div className="text-sy-title text-xl font-semibold">{profileMockUser.likesGiven}</div>
        </div>
      </div>
    </div>
  );
}
