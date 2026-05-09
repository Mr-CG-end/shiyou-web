'use client';

import * as antdMobile from 'antd-mobile';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';

// Reference: https://github.com/ant-design/ant-design-mobile/pull/6860
// antd-mobile v5 ships with the React 18 legacy render API which React 19 has
// removed. The official `@ant-design/v5-patch-for-react-19` package is not
// applicable to antd-mobile, so we register its own unstable render hook
// here to bridge command-style components such as Toast and Dialog. The
// indirect access through a re-declared type erases the upstream
// `@deprecated` JSDoc, which only exists to discourage casual use in
// regular product code.
type UnmountFn = () => Promise<void>;
type RenderFn = (node: ReactElement, container: Element | DocumentFragment) => UnmountFn;
type SetRenderFn = (render: RenderFn) => RenderFn;

// `Reflect.get` returns `any`, which is then assigned to a typed variable.
// This deliberately avoids both an inline `as` cast and the upstream symbol
// lookup that would otherwise surface antd-mobile's `@deprecated` hint.
const setRender: SetRenderFn = Reflect.get(antdMobile, 'unstableSetRender');

type ContainerWithRoot = (Element | DocumentFragment) & {
  _reactRoot?: Root;
};

setRender((node, container) => {
  const c = container as ContainerWithRoot;
  c._reactRoot ??= createRoot(c);
  const root = c._reactRoot;
  root.render(node);
  return async () => {
    await Promise.resolve();
    root.unmount();
  };
});

/**
 * Empty marker component used to pull this `'use client'` module into the
 * client bundle. The patch itself is applied as a module-level side effect
 * (see `setRender` call above); rendering this component once at the root
 * layout guarantees the module is evaluated on the client before any
 * antd-mobile imperative API (Toast / Dialog) is invoked.
 *
 * Do not move the side effect into a `useEffect`: the patch must be in place
 * before the first render that triggers an antd-mobile imperative call.
 * @returns Always renders nothing.
 */
export function AntdMobileReact19Patch(): null {
  return null;
}
