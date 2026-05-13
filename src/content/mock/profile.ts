export type ProfileMockUser = {
  nickname: string;
  bio: string;
  city: string;
  joinDate: string;
  avatar: string;
  reviewsCount: number;
  likesReceived: number;
  likesGiven: number;
};

export const profileMockUser: ProfileMockUser = {
  nickname: '小熊软糖',
  bio: '美食治愈一切，认真记录校园里的好味道',
  city: '新乡',
  joinDate: '2026 年 3 月加入',
  avatar: '/assets/mock/mobile-home/avatars/avatar-author-girl.webp',
  reviewsCount: 12,
  likesReceived: 128,
  likesGiven: 36,
};
