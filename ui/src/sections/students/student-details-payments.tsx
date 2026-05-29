import type { IStudentItem } from 'src/types/student';
import type { IPaymentItem } from 'src/types/payment';

import dayjs from 'dayjs';
import { useState } from 'react';
import { Trans } from 'react-i18next';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { deletePayment, useGetPaymentsByStudent } from 'src/actions/payment';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { LoadingScreen } from 'src/components/loading-screen';

import { usePermissions } from 'src/auth/hooks';

import { SubscriptionCollectDialog } from '../subscriptions/subscription-collect-dialog';

// ----------------------------------------------------------------------

const periodLabel = (period?: string | null) =>
  period ? dayjs(`${period}-01`).format('MMMM YYYY') : '—';

const BILLABLE = ['ACTIVE', 'LATE'];

type Props = { student: IStudentItem };

export function StudentDetailsPayments({ student }: Props) {
  const { t } = useTranslate(['students', 'common']);
  const collectDialog = useBoolean();
  const confirmDelete = useBoolean();
  const [target, setTarget] = useState<IPaymentItem | null>(null);

  const { has, isSuperAdmin } = usePermissions();
  const canCollect = has('COLLECT.SUBSCRIPTION');
  // Undoing a payment is an audit-sensitive action — restrict to the Owner.
  const canUndo = isSuperAdmin;

  const { payments, loading, refetch } = useGetPaymentsByStudent(student.id);

  const currentPeriod = dayjs().format('YYYY-MM');
  const fee = student.shiftId?.subscriptionFee ?? 0;
  const paidThisMonth = payments.some(
    (p) => p.type === 'SUBSCRIPTION' && p.period === currentPeriod
  );
  const billable = BILLABLE.includes(student.status);

  const collectDisabledReason = !billable
    ? t('details.payments.blockedNotActive')
    : paidThisMonth
      ? t('details.payments.blockedAlreadyPaid', { period: periodLabel(currentPeriod) })
      : '';

  const handleDelete = async () => {
    if (!target) return;
    try {
      await deletePayment(target._id);
      toast.success(t('details.payments.removed'));
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('details.payments.removeFailed'));
    } finally {
      confirmDelete.onFalse();
      setTarget(null);
    }
  };

  const renderConfirmDelete = () => (
    <ConfirmDialog
      open={confirmDelete.value}
      onClose={confirmDelete.onFalse}
      title={t('details.payments.undoTitle')}
      content={
        <Trans
          i18nKey="details.payments.undoConfirm"
          ns="students"
          values={{ period: periodLabel(target?.period) }}
          components={{ strong: <strong /> }}
        />
      }
      action={
        <Button variant="contained" color="error" onClick={handleDelete}>
          {t('common:actions.undo')}
        </Button>
      }
    />
  );

  return (
    <>
      {canCollect && (
        <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Tooltip arrow title={collectDisabledReason}>
            <Box component="span" sx={{ display: 'inline-flex' }}>
              <Button
                variant="contained"
                startIcon={<Iconify icon="solar:bill-list-bold" />}
                onClick={collectDialog.onTrue}
                disabled={!!collectDisabledReason}
              >
                {t('details.payments.collectButton', { period: periodLabel(currentPeriod) })}
              </Button>
            </Box>
          </Tooltip>
        </Box>
      )}

      {loading ? (
        <LoadingScreen />
      ) : payments.length === 0 ? (
        <Card>
          <EmptyContent
            title={t('details.payments.emptyTitle')}
            description={t('details.payments.emptySubtitle')}
            sx={{ py: 8 }}
          />
        </Card>
      ) : (
        <Card>
          <Stack divider={<Divider sx={{ borderStyle: 'dashed' }} />}>
            {payments.map((payment) => (
              <Box
                key={payment._id}
                sx={{ p: 2.5, gap: 2, display: 'flex', alignItems: 'center' }}
              >
                <Box sx={{ flex: '1 1 auto' }}>
                  <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="subtitle2">{periodLabel(payment.period)}</Typography>
                    <Label variant="soft" color="success">
                      {payment.amount.toLocaleString()}
                    </Label>
                    <Label variant="soft" color="default">
                      {payment.method}
                    </Label>
                  </Box>

                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Collected by {payment.collectedBy?.name ?? t('common:misc.unknown')} · {fDate(payment.collectedAt)}
                  </Typography>

                  {payment.note && (
                    <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
                      {payment.note}
                    </Typography>
                  )}
                </Box>

                {canUndo && (
                  <Tooltip title={t('details.payments.undoTooltip')} placement="top" arrow>
                    <IconButton
                      color="default"
                      onClick={() => {
                        setTarget(payment);
                        confirmDelete.onTrue();
                      }}
                    >
                      <Iconify icon="solar:trash-bin-trash-bold" />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            ))}
          </Stack>
        </Card>
      )}

      <SubscriptionCollectDialog
        open={collectDialog.value}
        onClose={collectDialog.onFalse}
        studentId={student.id}
        studentName={student.name}
        period={currentPeriod}
        fee={fee}
        onSuccess={() => {
          collectDialog.onFalse();
          refetch();
        }}
      />

      {renderConfirmDelete()}
    </>
  );
}
