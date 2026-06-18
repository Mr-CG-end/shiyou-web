import { PublishReviewClient } from './_components/PublishReviewClient';
import {
  parsePublishScopeFilter,
  parsePublishSheet,
  parsePublishSubmitStatus,
  parsePublishViewerRole,
  resolveInitialPublishStep,
} from './publish-review-state';

type PublishPageSearchParams = {
  step?: string | string[];
  viewer?: string | string[];
  sheet?: string | string[];
  scope?: string | string[];
  status?: string | string[];
  storeId?: string | string[];
  voucher?: string | string[];
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PublishPage(props: {
  searchParams: Promise<PublishPageSearchParams>;
}) {
  const searchParams = await props.searchParams;

  // 默认先进入评价表单，选店由表单内按钮进入；查询参数仍用于设计稿预览与子流程返回。
  const initialStep = resolveInitialPublishStep(firstQueryValue(searchParams.step));
  const viewerRole = parsePublishViewerRole(firstQueryValue(searchParams.viewer)) ?? 'user';
  const initialSheet = parsePublishSheet(firstQueryValue(searchParams.sheet));
  const initialScope = parsePublishScopeFilter(firstQueryValue(searchParams.scope)) ?? 'all';
  const initialSubmitStatus =
    parsePublishSubmitStatus(firstQueryValue(searchParams.status)) ?? 'idle';
  const initialStoreId = firstQueryValue(searchParams.storeId);
  const previewVoucherUploaded = firstQueryValue(searchParams.voucher) === 'uploaded';

  return (
    <PublishReviewClient
      initialScope={initialScope}
      initialSheet={initialSheet}
      initialStep={initialStep}
      initialStoreId={initialStoreId}
      initialSubmitStatus={initialSubmitStatus}
      previewVoucherUploaded={previewVoucherUploaded}
      viewerRole={viewerRole}
    />
  );
}
