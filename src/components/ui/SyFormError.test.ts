import { describe, expect, it } from 'vitest';
import { SyFormError } from './SyFormError';

describe('SyFormError', () => {
  it('reserves a stable error row without announcing an empty error', () => {
    const element = SyFormError({
      id: 'phone-error',
      message: null,
      reserveSpace: true,
    });

    expect(element).not.toBeNull();
    expect(element?.props.id).toBe('phone-error');
    expect(element?.props.role).toBeUndefined();
    expect(element?.props['aria-hidden']).toBe('true');
  });

  it('announces visible errors', () => {
    const element = SyFormError({
      id: 'phone-error',
      message: '请输入正确的手机号',
      reserveSpace: true,
    });

    expect(element?.props.id).toBe('phone-error');
    expect(element?.props.role).toBe('alert');
    expect(element?.props['aria-hidden']).toBeUndefined();
  });
});
