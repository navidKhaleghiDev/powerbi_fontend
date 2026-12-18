import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

interface Props {
  hasSavedChart: boolean;
  canSave: boolean;
  nameInvalid: boolean;
  saving: boolean;
  deleting: boolean;
  saveMessage: string;
  saveMessageIsError: boolean;
  deleteError?: string;

  onBack: () => void;
  onSave: () => void;
  onDelete: (onSuccess: () => void) => void;
  onValidate: () => void;
  onFocusName: () => void;
}

export function ChartEditorHeader({
  hasSavedChart,
  canSave,
  nameInvalid,
  saving,
  deleting,
  saveMessage,
  saveMessageIsError,
  deleteError,
  onBack,
  onSave,
  onDelete,
  onValidate,
  onFocusName,
}: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [attemptedSave, setAttemptedSave] = useState(false);

  const t = useTranslations('localWorkbook');
  const locale = useLocale();

  const isBusy = saving || deleting;

  const handleSave = () => {
    setAttemptedSave(true);
    onValidate();

    if (nameInvalid) {
      onFocusName();
      return;
    }

    if (canSave) {
      onSave();
    }
  };

  const handleDelete = () => {
    onDelete(() => setConfirmDelete(false));
  };

  const saveLabel = hasSavedChart ? t('updateChart') : t('saveChart');

  const saveTitle = hasSavedChart
    ? t('updateChart')
    : canSave
      ? t('saveChart')
      : nameInvalid
        ? t('chartNameRequired')
        : t('chartSaveIncomplete');

  return (
    <>
      <header className="flex min-h-14 items-center justify-between gap-3 border-b border-[#dce5ef] bg-[#f8fafc]! px-5 py-2 text-[#17243b]! max-[620px]:flex-wrap">
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft size={18} className="rtl:-scale-x-100" aria-hidden />

          {locale === 'fa' ? 'بازگشت' : 'Back'}
        </Button>

        <div className="flex flex-wrap items-center justify-end gap-2.5 max-[620px]:gap-1.5">
          {attemptedSave && !canSave && !nameInvalid && (
            <span role="alert" className="max-w-96 text-xs text-[#52627a]">
              {t('chartSaveIncomplete')}
            </span>
          )}

          {saveMessage && (
            <span
              role={saveMessageIsError ? 'alert' : 'status'}
              className="max-w-96 text-xs text-[#52627a]"
            >
              {saveMessage}
            </span>
          )}

          <Button
            type="button"
            variant="outline"
            className="rounded-lg! border-[#e4b7b7]! bg-white! px-3.5! py-2! text-[#b4233e]!"
            disabled={!hasSavedChart || isBusy}
            title={hasSavedChart ? t('deleteSavedChart') : t('noSavedChart')}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={16} aria-hidden />
            {t('deleteSavedChart')}
          </Button>

          <Button
            type="button"
            className="rounded-lg! border-[#2647b1]! bg-[#2647b1]! px-3.5! py-2! text-white! hover:bg-[#1c3d9b]! disabled:opacity-60!"
            disabled={isBusy}
            title={saveTitle}
            onClick={handleSave}
          >
            <Save size={16} aria-hidden />
            {saveLabel}
          </Button>
        </div>
      </header>

      <Dialog open={confirmDelete && hasSavedChart} onClose={() => setConfirmDelete(false)}>
        <header>
          <DialogTitle>{t('deleteSavedChart')}</DialogTitle>
        </header>

        <p>{t('confirmDeleteSavedChart')}</p>

        <footer dir="ltr" className="mt-4 flex justify-start gap-2">
          <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>

          <Button type="button" disabled={deleting} onClick={handleDelete}>
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>

        {deleteError && <p role="alert">{deleteError}</p>}
      </Dialog>
    </>
  );
}
