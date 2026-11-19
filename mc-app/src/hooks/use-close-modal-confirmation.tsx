import { useMemo, useState, useSyncExternalStore } from 'react';
import { ConfirmationDialog, Text } from '@commercetools/nimbus';

/**
 * The open state lives in a small store instead of in the host component's state, so that
 * `ConfirmationModal` can be one stable component. If it were re-created on every render of the
 * host (a new component type each time), React would unmount and remount the dialog whenever the
 * host re-renders, for example on each Formik change while the dialog is open: the focus would be
 * lost and the dialog could not animate out.
 */
const createOpenStore = () => {
  let isOpen = false;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => isOpen,
    setOpen: (next: boolean) => {
      if (isOpen !== next) {
        isOpen = next;
        listeners.forEach((listener) => listener());
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export const useCloseModalConfirmation = () => {
  const [store] = useState(createOpenStore);

  const showConfirmationModal = (
    displayModal: boolean,
    onCloseConfirmation: () => void
  ) => {
    if (displayModal) {
      store.setOpen(true);
    } else {
      onCloseConfirmation();
    }
  };

  const ConfirmationModal = useMemo(
    () =>
      function ConfirmationModal(props: { onCloseConfirmation: () => void }) {
        const isOpen = useSyncExternalStore(store.subscribe, store.getSnapshot);
        const handleClose = () => store.setOpen(false);

        return (
          <ConfirmationDialog
            onCancel={handleClose}
            onOpenChange={(open) => {
              if (!open) {
                handleClose();
              }
            }}
            onConfirm={() => {
              props.onCloseConfirmation();
              handleClose();
            }}
            isOpen={isOpen}
            title="Discard changes?"
          >
            <Text>Your changes will be lost.</Text>
          </ConfirmationDialog>
        );
      },
    [store]
  );

  return { showConfirmationModal, ConfirmationModal };
};
