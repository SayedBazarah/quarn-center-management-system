import type { IBillItem, ISubscriptionBill, IRegistrationBill } from 'src/types/payment';
import type { IStudentItem } from 'src/types/student';

import dayjs from 'dayjs';
import { useState } from 'react';
import { Trans } from 'react-i18next';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { deletePayment, useGetStudentBills } from 'src/actions/payment';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { LoadingScreen } from 'src/components/loading-screen';

import { usePermissions } from 'src/auth/hooks';

import { SubscriptionCollectDialog } from '../subscriptions/subscription-collect-dialog';
import { RegistrationCollectDialog } from '../subscriptions/registration-collect-dialog';

// ----------------------------------------------------------------------

const periodLabel = (period?: string | null) =>
  period ? dayjs(`${period}-01`).format('MMMM YYYY') : '—';

type Props = { student: IStudentItem };

export function StudentDetailsPayments({ student }: Props) {
  const { t } = useTranslate(['students', 'common']);
  const collectSubDialog = useBoolean();
  const collectRegDialog = useBoolean();
  const confirmDelete = useBoolean();
  const [subTarget, setSubTarget] = useState<ISubscriptionBill | null>(null);
  const [regTarget, setRegTarget] = useState<IRegistrationBill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IBillItem | null>(null);

  const { has, isSuperAdmin } = usePermissions();
  const canCollectSub = has('COLLECT.SUBSCRIPTION');
  const canCollectReg = has('COLLECT.REGISTRATION');
  const canUndo = isSuperAdmin;
  const billableNow = student.status === 'ACTIVE' || student.status === 'LATE';

  const { bills, loading, refetch } = useGetStudentBills(student.id);

  const unpaidCount = bills.filter((b) => !b.paid).length;

  const handleDelete = async () => {
    if (!deleteTarget?.payment) return;
    try {
      await deletePayment(deleteTarget.payment._id);
      toast.success(t('details.payments.removed'));
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('details.payments.removeFailed'));
    } finally {
      confirmDelete.onFalse();
      setDeleteTarget(null);
    }
  };

  const deleteContent =
    deleteTarget?.type === 'REGISTRATION' ? (
      t('details.payments.registrationBill')
    ) : (
      <Trans
        i18nKey="details.payments.undoConfirm"
        ns="students"
        values={{ period: periodLabel(deleteTarget?.type === 'SUBSCRIPTION' ? deleteTarget.period : null) }}
        components={{ strong: <strong /> }}
      />
    );

  const renderConfirmDelete = () => (
    <ConfirmDialog
      open={confirmDelete.value}
      onClose={confirmDelete.onFalse}
      title={t('details.payments.undoTitle')}
      content={deleteContent}
      action={
        <Button variant="contained" color="error" onClick={handleDelete}>
          {t('common:actions.undo')}
        </Button>
      }
    />
  );

  if (loading) return <LoadingScreen />;

  if (bills.length === 0) {
    return (
      <Card>
        <EmptyContent
          title={t('details.payments.emptyTitle')}
          description={t('details.payments.emptySubtitle')}
          sx={{ py: 8 }}
        />
      </Card>
    );
  }

  return (
    <>
      <Stack spacing={3}>
        <Box>
          <Typography variant="subtitle1">{t('details.payments.title')}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {t('details.payments.subtitle')}
          </Typography>
        </Box>

        {unpaidCount > 0 && (
          <Alert
            severity={unpaidCount > 1 ? 'warning' : 'info'}
            icon={<Iconify icon="solar:bill-list-bold" />}
          >
            {t('details.payments.outstandingBanner', { count: unpaidCount })}
          </Alert>
        )}

        <Card>
          <Stack divider={<Divider sx={{ borderStyle: 'dashed' }} />}>
            {bills.map((bill) => (
              <BillRow
                key={bill.type === 'SUBSCRIPTION' ? `s-${bill.period}` : 'r-registration'}
                bill={bill}
                canCollectSub={canCollectSub}
                canCollectReg={canCollectReg}
                canUndo={canUndo}
                billableNow={billableNow}
                onCollect={() => {
                  if (bill.type === 'SUBSCRIPTION') {
                    setSubTarget(bill);
                    collectSubDialog.onTrue();
                  } else {
                    setRegTarget(bill);
                    collectRegDialog.onTrue();
                  }
                }}
                onUndo={() => {
                  setDeleteTarget(bill);
                  confirmDelete.onTrue();
                }}
              />
            ))}
          </Stack>
        </Card>
      </Stack>

      {subTarget && (
        <SubscriptionCollectDialog
          open={collectSubDialog.value}
          onClose={() => {
            collectSubDialog.onFalse();
            setSubTarget(null);
          }}
          studentId={student.id}
          studentName={student.name}
          period={subTarget.period}
          fee={subTarget.expectedAmount}
          onSuccess={() => {
            collectSubDialog.onFalse();
            setSubTarget(null);
            refetch();
          }}
        />
      )}

      {regTarget && (
        <RegistrationCollectDialog
          open={collectRegDialog.value}
          onClose={() => {
            collectRegDialog.onFalse();
            setRegTarget(null);
          }}
          studentId={student.id}
          studentName={student.name}
          fee={regTarget.expectedAmount}
          onSuccess={() => {
            collectRegDialog.onFalse();
            setRegTarget(null);
            refetch();
          }}
        />
      )}

      {renderConfirmDelete()}
    </>
  );
}

// ----------------------------------------------------------------------

function BillRow({
  bill,
  canCollectSub,
  canCollectReg,
  canUndo,
  billableNow,
  onCollect,
  onUndo,
}: {
  bill: IBillItem;
  canCollectSub: boolean;
  canCollectReg: boolean;
  canUndo: boolean;
  billableNow: boolean;
  onCollect: () => void;
  onUndo: () => void;
}) {
  const { t } = useTranslate(['students', 'common']);

  const isRegistration = bill.type === 'REGISTRATION';
  const canCollect = isRegistration ? canCollectReg : canCollectSub;
  const paidAmount = bill.payment?.amount ?? bill.expectedAmount;
  const proRated = bill.type === 'SUBSCRIPTION' && bill.proRated;

  return (
    <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box sx={{ flex: '1 1 220px', minWidth: 220 }}>
        <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="subtitle2">
            {isRegistration ? t('details.payments.registrationBill') : periodLabel(bill.period)}
          </Typography>
          {!isRegistration && bill.isFirstMonth && (
            <Chip
              size="small"
              variant="outlined"
              label={t('details.payments.firstMonthChip')}
              color="info"
            />
          )}
          {isRegistration && (
            <Chip
              size="small"
              variant="outlined"
              label={t('details.payments.registrationSubtitle')}
              color="warning"
            />
          )}
        </Box>

        {proRated && (
          <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.25, display: 'block' }}>
            {t('details.payments.daysOf', {
              charged: bill.chargedDays,
              total: bill.daysInMonth,
            })}{' '}
            · {t('details.payments.proratedNote')}
          </Typography>
        )}
      </Box>

      <Box sx={{ minWidth: 120, textAlign: 'end' }}>
        <Typography variant="subtitle1">{paidAmount.toLocaleString()}</Typography>
        {proRated && (
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
            / {bill.fee.toLocaleString()}
          </Typography>
        )}
      </Box>

      <Box sx={{ minWidth: 160 }}>
        {bill.paid && bill.payment ? (
          <Stack spacing={0.25}>
            <Label variant="soft" color="success">
              {t('common:status.paid')}
            </Label>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('details.payments.paidBy', {
                name: bill.payment.collectedBy?.name ?? t('common:misc.unknown'),
              })}{' '}
              · {fDate(bill.payment.collectedAt)}
            </Typography>
          </Stack>
        ) : (
          <Label variant="soft" color="warning">
            {t('common:status.unpaid')}
          </Label>
        )}
      </Box>

      <Box>
        {bill.paid ? (
          canUndo && (
            <Tooltip title={t('details.payments.undoTooltip')} placement="top" arrow>
              <IconButton color="default" onClick={onUndo}>
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            </Tooltip>
          )
        ) : (
          <Button
            variant="contained"
            color="primary"
            disabled={!canCollect || !billableNow}
            startIcon={<Iconify icon="solar:bill-list-bold" />}
            onClick={onCollect}
          >
            {t('details.payments.collect')}
          </Button>
        )}
      </Box>
    </Box>
  );
}
