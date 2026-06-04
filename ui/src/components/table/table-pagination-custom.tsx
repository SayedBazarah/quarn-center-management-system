import type { Theme, SxProps } from '@mui/material/styles';
import type { TablePaginationProps } from '@mui/material/TablePagination';

import Box from '@mui/material/Box';
import TablePagination from '@mui/material/TablePagination';

import { useTranslate } from 'src/locales';

// ----------------------------------------------------------------------

export type TablePaginationCustomProps = TablePaginationProps & {
  // Kept for call-site compatibility; the compact/dense toggle is intentionally
  // not rendered (compact mode is always off).
  dense?: boolean;
  sx?: SxProps<Theme>;
  onChangeDense?: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export function TablePaginationCustom({
  sx,
  dense,
  onChangeDense,
  rowsPerPageOptions = [25, 50, 100],
  ...other
}: TablePaginationCustomProps) {
  const { t } = useTranslate('common');

  return (
    <Box sx={[{ position: 'relative' }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <TablePagination
        rowsPerPageOptions={rowsPerPageOptions}
        component="div"
        labelRowsPerPage={t('table.rowsPerPage')}
        labelDisplayedRows={({ from, to, count }) =>
          t('table.displayedRows', {
            from,
            to,
            count: count === -1 ? `${to}+` : count,
          })
        }
        {...other}
        sx={{ borderTopColor: 'transparent' }}
      />
    </Box>
  );
}
