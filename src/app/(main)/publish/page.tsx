import { findPublishStoreById } from '@/content/mock/publish-review';
import { PublishReviewClient } from './_components/PublishReviewClient';
import {
  parsePublishScopeFilter,
  parsePublishSheet,
  parsePublishStep,
  parsePublishSubmitStatus,
  parsePublishViewerRole,
} from './publish-review-state';

type PublishPageSearchParams = {
  step?: string | string[];
  storeId?: string | string[];
  viewer?: string | string[];
  sheet?: string | string[];
  scope?: string | string[];
  status?: string | string[];
  voucher?: string | string[];
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PublishPage(props: {
  searchParams: Promise<PublishPageSearchParams>;
}) {
  const searchParams = await props.searchParams;

  const storeId = firstQueryValue(searchParams.storeId);
  const initialStore = findPublishStoreById(storeId);
  const queryStep = parsePublishStep(firstQueryValue(searchParams.step));
  // 服务端意图：有 storeId 命中则进入主表单，否则停在店铺搜索；查询参数显式覆盖优先用于设计稿预览。
  const initialStep = queryStep ?? (initialStore ? 'reviewForm' : 'storeSearch');
  const viewerRole = parsePublishViewerRole(firstQueryValue(searchParams.viewer)) ?? 'user';
  const initialSheet = parsePublishSheet(firstQueryValue(searchParams.sheet));
  const initialScope = parsePublishScopeFilter(firstQueryValue(searchParams.scope)) ?? 'all';
  const initialSubmitStatus =
    parsePublishSubmitStatus(firstQueryValue(searchParams.status)) ?? 'idle';
  const previewVoucherUploaded = firstQueryValue(searchParams.voucher) === 'uploaded';

  return (
    <PublishReviewClient
      initialScope={initialScope}
      initialSheet={initialSheet}
      initialStep={initialStep}
      initialStore={initialStore}
      initialSubmitStatus={initialSubmitStatus}
      previewVoucherUploaded={previewVoucherUploaded}
      viewerRole={viewerRole}
    />
  );
}
