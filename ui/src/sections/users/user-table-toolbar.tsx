import type { SelectChangeEvent } from '@mui/material/Select';
import type { UseSetStateReturn } from 'minimal-shared/hooks';
import type { IUserOption, IUserTableFilters } from 'src/types/user';

import { useCallback } from 'react';

import Box from '@mui/material/Box';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Props = {
  onResetPage: () => void;
  filters: UseSetStateReturn<IUserTableFilters>;
  options: { roles: IUserOption[] };
};

export function UserTableToolbar({ filters, options, onResetPage }: Props) {
  const { t } = useTranslate(['users', 'common']);
  const { state: currentFilters, setState: updateFilters } = filters;

  const handleFilterName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onResetPage();
      updateFilters({ name: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterRole = useCallback(
    (event: SelectChangeEvent) => {
      onResetPage();
      updateFilters({ role: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        pr: { xs: 2.5, md: 1 },
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-end', md: 'center' },
      }}
    >
      <FormControl sx={{ flexShrink: 0, width: { xs: 1, md: 220 } }}>
        <InputLabel htmlFor="filter-role-select">{t('list.toolbar.role')}</InputLabel>
        <Select
          label={t('list.toolbar.role')}
          value={currentFilters.role}
          onChange={handleFilterRole}
          inputProps={{ id: 'filter-role-select' }}
          MenuProps={{ slotProps: { paper: { sx: { maxHeight: 240 } } } }}
        >
          <MenuItem value="all">{t('list.toolbar.allRoles')}</MenuItem>
          {options.roles.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {t(`common:roles.names.${option.label}`, { defaultValue: option.label })}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Box sx={{ gap: 2, width: 1, flexGrow: 1, display: 'flex', alignItems: 'center' }}>
        <TextField
          fullWidth
          value={currentFilters.name}
          onChange={handleFilterName}
          placeholder={t('list.toolbar.search')}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
    </Box>
  );
}
