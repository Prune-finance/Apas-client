"use client";

import { useState } from "react";
import { IconTrash } from "@tabler/icons-react";
import ModalComponent from "@/ui/components/Modal";
import { discardTransferDraft } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import useNotification from "@/lib/hooks/notification";

/** Confirms, then DELETE /send-money/transfers/:id. Only a DRAFT can be discarded. */
export default function DiscardDraftModal({
  draft,
  onClose,
  onDiscarded,
}: {
  /** the draft to discard; null keeps the modal closed */
  draft: { id: string; reference: string } | null;
  onClose: () => void;
  onDiscarded: (id: string) => void;
}) {
  const { handleError, handleSuccess } = useNotification();
  const [discarding, setDiscarding] = useState(false);

  const discard = async () => {
    if (!draft || discarding) return;
    setDiscarding(true);
    try {
      const message = await discardTransferDraft(draft.id);
      handleSuccess(message, `${draft.reference} won't be sent.`);
      onDiscarded(draft.id);
    } catch (err) {
      handleError("Couldn't discard the draft", apiErrorMessage(err));
    } finally {
      setDiscarding(false);
    }
  };

  return (
    <ModalComponent
      opened={!!draft}
      close={() => !discarding && onClose()}
      icon={<IconTrash color="#D92D20" />}
      color="#FEF3F2"
      title="Discard draft"
      text={draft ? `${draft.reference} will be deleted and won't be sent. This can't be undone.` : ""}
      customApproveMessage="Yes, discard"
      action={discard}
      processing={discarding}
      size={400}
      btnColor="var(--prune-text-gray-800)"
    />
  );
}
