import type { ReactNode } from 'react';
import { FormActionBar, ModalPage } from '@commercetools/nimbus';
import { useCloseModalConfirmation } from '../../../hooks/use-close-modal-confirmation';

type Props = {
  title: string;
  /** Whether the form has unsaved changes. When true, closing asks for confirmation first. */
  isDirty: boolean;
  isSubmitting: boolean;
  isSaveDisabled?: boolean;
  saveLabel?: string;
  onSave: () => void;
  /** Renders the delete button when given. */
  onDelete?: () => void;
  /** Leaves the page. It is called straight away for a clean form and after the confirmation otherwise. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * Modal page shell shared by the "create" and "details" pages of a bundle schema (replaces the
 * app-kit `CustomFormModalPage`). Escape, the back button and Cancel all go through the
 * "Discard changes?" confirmation when the form is dirty.
 */
const SchemaModalPage = ({
  title,
  isDirty,
  isSubmitting,
  isSaveDisabled,
  saveLabel,
  onSave,
  onDelete,
  onClose,
  children,
}: Props) => {
  const { showConfirmationModal, ConfirmationModal } =
    useCloseModalConfirmation();

  const requestClose = () => showConfirmationModal(isDirty, onClose);

  return (
    <>
      <ModalPage.Root isOpen onClose={requestClose}>
        <ModalPage.TopBar
          // Nimbus shows this as the breadcrumb of the page `onClose` goes back to: the schema list,
          // which the app's menu (custom-application-config.mjs) calls "Schema Editor".
          previousPathLabel="Schema Editor"
          currentPathLabel={title}
        />
        <ModalPage.Header>
          <ModalPage.Title>{title}</ModalPage.Title>
        </ModalPage.Header>
        <ModalPage.Content>{children}</ModalPage.Content>
        <ModalPage.Footer>
          <FormActionBar
            onSave={onSave}
            onCancel={requestClose}
            onDelete={onDelete}
            saveLabel={saveLabel}
            isSaveDisabled={isSaveDisabled}
            isSaveLoading={isSubmitting}
          />
        </ModalPage.Footer>
      </ModalPage.Root>
      <ConfirmationModal onCloseConfirmation={onClose} />
    </>
  );
};
SchemaModalPage.displayName = 'SchemaModalPage';

export default SchemaModalPage;
