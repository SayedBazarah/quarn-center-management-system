import type { IShiftItem, IBranchItem } from 'src/types/branch';

import { useState } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';

import { deleteShift } from 'src/actions/branch';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { fFee, fShiftTime } from './utils';
import { ShiftFormDialog } from './shift-form-dialog';

// ----------------------------------------------------------------------

type Props = {
  branch: IBranchItem;
  onChanged: () => void;
};

export function BranchDetailsShifts({ branch, onChanged }: Props) {
  const shifts = branch.shifts ?? [];

  const formDialog = useBoolean();
  const confirmDialog = useBoolean();

  const [editing, setEditing] = useState<IShiftItem | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<IShiftItem | null>(null);

  const handleNew = () => {
    setEditing(undefined);
    formDialog.onTrue();
  };

  const handleEdit = (shift: IShiftItem) => {
    setEditing(shift);
    formDialog.onTrue();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteShift(branch.id, pendingDelete._id);
      toast.success('Shift deleted!');
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      confirmDialog.onFalse();
      setPendingDelete(null);
    }
  };

  return (
    <>
      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
        <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={handleNew}>
          New shift
        </Button>
      </Box>

      <Card>
        {shifts.length === 0 ? (
          <EmptyContent
            title="No shifts yet"
            description="Add a shift to define class times and the fees students pay."
            sx={{ py: 8 }}
          />
        ) : (
          <Scrollbar>
            <Table sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Shift</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Registration fee</TableCell>
                  <TableCell>Monthly fee</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {shifts.map((shift) => (
                  <TableRow key={shift._id} hover>
                    <TableCell sx={{ typography: 'subtitle2' }}>{shift.name}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                      {fShiftTime(shift.startTime, shift.endTime)}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{fFee(shift.registrationFee)}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{fFee(shift.subscriptionFee)}</TableCell>
                    <TableCell>
                      <Label variant="soft" color={shift.isActive ? 'success' : 'default'}>
                        {shift.isActive ? 'Active' : 'Inactive'}
                      </Label>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit" placement="top" arrow>
                        <IconButton onClick={() => handleEdit(shift)}>
                          <Iconify icon="solar:pen-bold" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete" placement="top" arrow>
                        <IconButton
                          color="error"
                          onClick={() => {
                            setPendingDelete(shift);
                            confirmDialog.onTrue();
                          }}
                        >
                          <Iconify icon="solar:trash-bin-trash-bold" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Scrollbar>
        )}
      </Card>

      <ShiftFormDialog
        open={formDialog.value}
        onClose={formDialog.onFalse}
        branchId={branch.id}
        currentShift={editing}
        onSuccess={() => {
          formDialog.onFalse();
          onChanged();
        }}
      />

      <ConfirmDialog
        open={confirmDialog.value}
        onClose={confirmDialog.onFalse}
        title="Delete shift"
        content={
          <>
            Are you sure want to delete <strong>{pendingDelete?.name}</strong>?
          </>
        }
        action={
          <Button variant="contained" color="error" onClick={handleConfirmDelete}>
            Delete
          </Button>
        }
      />
    </>
  );
}
