import type { SelectChangeEvent } from '@mui/material/Select';
import type { UseSetStateReturn } from 'minimal-shared/hooks';
import type { ICourseTableFilters } from 'src/types/course';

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
  filters: UseSetStateReturn<ICourseTableFilters>;
};

export function CourseTableToolbar({ filters, onResetPage }: Props) {
  const { t } = useTranslate('courses');
  const { state: currentFilters, setState: updateFilters } = filters;

  const handleFilterName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onResetPage();
      updateFilters({ name: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  const handleFilterType = useCallback(
    (event: SelectChangeEvent) => {
      onResetPage();
      updateFilters({ type: event.target.value });
    },
    [onResetPage, updateFilters]
  );

  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-end', md: 'center' },
      }}
    >
      <FormControl sx={{ flexShrink: 0, width: { xs: 1, md: 200 } }}>
        <InputLabel htmlFor="filter-type-select">{t('list.toolbar.type')}</InputLabel>
        <Select
          label={t('list.toolbar.type')}
          value={currentFilters.type}
          onChange={handleFilterType}
          inputProps={{ id: 'filter-type-select' }}
        >
          <MenuItem value="all">{t('list.toolbar.allTypes')}</MenuItem>
          <MenuItem value="level">{t('list.toolbar.onlyLevels')}</MenuItem>
          <MenuItem value="course">{t('list.toolbar.onlyCourses')}</MenuItem>
        </Select>
      </FormControl>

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
    </Box>
  );
}
