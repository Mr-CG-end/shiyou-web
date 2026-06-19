import { describe, expect, it } from 'vitest';

describe('createQueryClient', () => {
  it('重新进入页面或切回窗口时重新校验过期数据', async () => {
    const queryProviderModule = await import('./QueryProvider');
    const createQueryClient = Reflect.get(queryProviderModule, 'createQueryClient');

    expect(createQueryClient).toBeTypeOf('function');

    const queryClient = Reflect.apply(createQueryClient, undefined, []);
    const queryOptions = queryClient.getDefaultOptions().queries;

    expect(queryOptions?.refetchOnMount).toBe(true);
    expect(queryOptions?.refetchOnWindowFocus).toBe(true);
  });
});
