import type { SelectChangeEvent } from '@mui/material/Select';
import type { UseSetStateReturn } from 'minimal-shared/hooks';
import type { IStudentOption, IStudentTableFilters } from 'src/types/student';

import { useCallback } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Props = {
  onResetPage: () => void;
  filters: UseSetStateReturn<IStudentTableFilters>;
  options: {
    branches: IStudentOption[];
    shifts: IStudentOption[];
    admins: IStudentOption[];
    teachers: IStudentOption[];
    levels: IStudentOption[];
  };
};

export function StudentTableToolbar({ filters, options, onResetPage }: Props) {
  const { t } = useTranslate('students');
  const { state: currentFilters, setState: updateFilters } = filters;

  const handleFilterName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onResetPage();
      updateFilters({ name: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  // Multi-select handlers. MUI hands back `value` as a string[] in `multiple`
  // mode; each picks/unpicks one option and keeps the rest.
  const handleFilterBranch = useCallback(
    (event: SelectChangeEvent<string[]>) => {
      onResetPage();
      updateFilters({ branch: event.target.value as string[] });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterShift = useCallback(
    (event: SelectChangeEvent<string[]>) => {
      onResetPage();
      updateFilters({ shift: event.target.value as string[] });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterAdmin = useCallback(
    (event: SelectChangeEvent<string[]>) => {
      onResetPage();
      updateFilters({ admin: event.target.value as string[] });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterTeacher = useCallback(
    (event: SelectChangeEvent<string[]>) => {
      onResetPage();
      updateFilters({ teacher: event.target.value as string[] });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterLevel = useCallback(
    (event: SelectChangeEvent) => {
      onResetPage();
      updateFilters({ level: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  // Multi-select: empty selection means "all". Selected options render as chips.
  const renderMultiSelect = (
    id: string,
    label: string,
    allLabel: string,
    value: string[],
    onChange: (event: SelectChangeEvent<string[]>) => void,
    items: IStudentOption[]
  ) => (
    <FormControl sx={{ flexShrink: 0, width: { xs: 1, md: 180 } }}>
      <InputLabel htmlFor={`filter-${id}-select`}>{label}</InputLabel>
      <Select
        multiple
        displayEmpty
        label={label}
        value={value}
        onChange={onChange}
        inputProps={{ id: `filter-${id}-select` }}
        renderValue={(selected) => {
          if (!selected.length) {
            return <Box sx={{ color: 'text.disabled' }}>{allLabel}</Box>;
          }
          return (
            <Box sx={{ gap: 0.5, display: 'flex', flexWrap: 'wrap' }}>
              {items
                .filter((option) => selected.includes(option.value))
                .map((option) => (
                  <Chip key={option.value} size="small" variant="soft" label={option.label} />
                ))}
            </Box>
          );
        }}
        MenuProps={{ slotProps: { paper: { sx: { maxHeight: 240 } } } }}
      >
        {items.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            <Checkbox size="small" disableRipple checked={value.includes(option.value)} />
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );

  const renderSelect = (
    id: string,
    label: string,
    allLabel: string,
    value: string,
    onChange: (event: SelectChangeEvent) => void,
    items: IStudentOption[]
  ) => (
    <FormControl sx={{ flexShrink: 0, width: { xs: 1, md: 180 } }}>
      <InputLabel htmlFor={`filter-${id}-select`}>{label}</InputLabel>
      <Select
        label={label}
        value={value}
        onChange={onChange}
        inputProps={{ id: `filter-${id}-select` }}
        MenuProps={{ slotProps: { paper: { sx: { maxHeight: 240 } } } }}
      >
        <MenuItem value="all">{allLabel}</MenuItem>
        {items.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );

  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        pr: { xs: 2.5, md: 1 },
        flexWrap: { md: 'wrap' },
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-end', md: 'center' },
      }}
    >
      {renderMultiSelect('branch', t('list.toolbar.branch'), t('list.toolbar.allBranches'), currentFilters.branch, handleFilterBranch, options.branches)}
      {renderMultiSelect('shift', t('list.toolbar.shift'), t('list.toolbar.allShifts'), currentFilters.shift, handleFilterShift, options.shifts)}
      {renderMultiSelect('admin', t('list.toolbar.admin'), t('list.toolbar.allAdmins'), currentFilters.admin, handleFilterAdmin, options.admins)}
      {renderMultiSelect('teacher', t('list.toolbar.teacher'), t('list.toolbar.allTeachers'), currentFilters.teacher, handleFilterTeacher, options.teachers)}
      {renderSelect('level', t('list.toolbar.level'), t('list.toolbar.allLevels'), currentFilters.level, handleFilterLevel, options.levels)}

      <Box sx={{ gap: 2, flexGrow: 1, display: 'flex', alignItems: 'center', width: { xs: 1, md: 'auto' }, minWidth: { md: 200 } }}>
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
