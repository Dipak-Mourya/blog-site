import { useCallback, useState } from 'react';

/**
 * Small helper for ConfirmDialog.
 *   const { dialogProps, confirm } = useConfirm();
 *   confirm({ title, description }, () => doDelete());
 *   <ConfirmDialog {...dialogProps} />
 */
export default function useConfirm() {
  const [state, setState] = useState(null);

  const confirm = useCallback((options, action) => {
    setState({ ...options, action });
  }, []);

  const close = useCallback(() => setState(null), []);

  const dialogProps = {
    open: !!state,
    title: state?.title,
    description: state?.description,
    confirmLabel: state?.confirmLabel,
    onCancel: close,
    onConfirm: () => {
      const { action } = state;
      close();
      action();
    },
  };

  return { dialogProps, confirm };
}
