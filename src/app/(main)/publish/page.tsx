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

  // 选店改为纯客户端搜索进入，服务端不再做 storeId 预选；查询参数仅用于设计稿预览。
  const initialStep = parsePublishStep(firstQueryValue(searchParams.step)) ?? 'storeSearch';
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
      initialSubmitStatus={initialSubmitStatus}
      previewVoucherUploaded={previewVoucherUploaded}
      viewerRole={viewerRole}
    />
  );
}
