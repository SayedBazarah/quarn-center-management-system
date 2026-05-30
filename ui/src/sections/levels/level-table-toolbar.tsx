import type { UseSetStateReturn } from 'minimal-shared/hooks';
import type { ILevelTableFilters } from 'src/types/level';

import { useCallback } from 'react';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type TeacherOption = { value: string; label: string };

type Props = {
  onResetPage: () => void;
  filters: UseSetStateReturn<ILevelTableFilters>;
  teacherOptions: TeacherOption[];
};

export function LevelTableToolbar({ filters, onResetPage, teacherOptions }: Props) {
  const { t } = useTranslate(['levels', 'common']);
  const { state: currentFilters, setState: updateFilters } = filters;

  const handleFilterName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onResetPage();
      updateFilters({ name: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterTeacher = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onResetPage();
      updateFilters({ teacherId: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        alignItems: 'center',
        flexDirection: { xs: 'column', md: 'row' },
      }}
    >
      <TextField
        fullWidth
        value={currentFilters.name}
        onChange={handleFilterName}
        placeholder={t('list.searchPlaceholder')}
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

      <TextField
        select
        value={currentFilters.teacherId}
        onChange={handleFilterTeacher}
        label={t('register.teacher')}
        sx={{ width: { xs: 1, md: 260 } }}
      >
        <MenuItem value="">{t('list.allTeachers')}</MenuItem>
        {teacherOptions.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  );
}
