import { useLayoutEffect, useRef } from 'react';

/** A dialog that is open while mounted. Without `onDismiss`, Escape does not close it. */
function Modal({ label, onDismiss, children, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    // Not the first button: a stray Enter should not answer or close anything.
    (dialog.querySelector('[data-autofocus]') || dialog).focus();
    return () => dialog.close();
  }, []);

  const handleCancel = (e) => {
    e.preventDefault();
    onDismiss?.();
  };
  // Browsers let a second Escape through even when the first was refused.
  const handleClose = () => {
    if (!ref.current || ref.current.open) return;
    if (onDismiss) onDismiss();
    else ref.current.showModal();
  };

  return (
    <dialog ref={ref} className="modal" aria-label={label} tabIndex={-1} onCancel={handleCancel} onClose={handleClose} {...props}>
      {children}
    </dialog>
  );
}

export default Modal;
