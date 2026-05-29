import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BranchesService } from './branches.service';
import {
  createBranchSchema,
  updateBranchSchema,
  branchQuerySchema,
  createShiftSchema,
  updateShiftSchema,
  branchIdParamSchema,
  shiftParamsSchema,
  CreateBranchDto,
  UpdateBranchDto,
  BranchQuery,
  CreateShiftDto,
  UpdateShiftDto,
} from './branches.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';
import { AuthUser } from '../../shared/types';

@ApiTags('Branches')
@ApiBearerAuth()
@Controller('api/branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  // --- Branches --------------------------------------------------------------
  @Get()
  @RequirePermissions('READ.BRANCH')
  @ApiOperation({ summary: 'List branches (scoped to the actor for Admin/Supervisor/Teacher)' })
  findAll(
    @Query(new ZodQueryPipe(branchQuerySchema)) query: BranchQuery,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.branchesService.findAll(query, actor);
  }

  @Get(':id')
  @RequirePermissions('READ.BRANCH')
  @ApiOperation({ summary: 'Get a branch (with its shifts)' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.branchesService.findOne(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.BRANCH')
  @ApiOperation({ summary: 'Create a branch' })
  create(@Body(new ZodValidationPipe(createBranchSchema)) body: CreateBranchDto) {
    return this.branchesService.create(body);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.BRANCH')
  @ApiOperation({ summary: 'Update a branch' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateBranchSchema)) body: UpdateBranchDto,
  ) {
    return this.branchesService.update(params.id, body);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.BRANCH')
  @ApiOperation({ summary: 'Delete a branch' })
  remove(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.branchesService.remove(params.id);
  }

  // --- Shifts ----------------------------------------------------------------
  @Get(':branchId/shifts')
  @RequirePermissions('READ.SHIFT')
  @ApiOperation({ summary: 'List a branch shifts' })
  listShifts(@Param(new ZodParamPipe(branchIdParamSchema)) params: { branchId: string }) {
    return this.branchesService.listShifts(params.branchId);
  }

  @Post(':branchId/shifts')
  @RequirePermissions('CREATE.SHIFT')
  @ApiOperation({ summary: 'Create a shift in a branch' })
  createShift(
    @Param(new ZodParamPipe(branchIdParamSchema)) params: { branchId: string },
    @Body(new ZodValidationPipe(createShiftSchema)) body: CreateShiftDto,
  ) {
    return this.branchesService.createShift(params.branchId, body);
  }

  @Patch(':branchId/shifts/:shiftId')
  @RequirePermissions('UPDATE.SHIFT')
  @ApiOperation({ summary: 'Update a shift' })
  updateShift(
    @Param(new ZodParamPipe(shiftParamsSchema)) params: { branchId: string; shiftId: string },
    @Body(new ZodValidationPipe(updateShiftSchema)) body: UpdateShiftDto,
  ) {
    return this.branchesService.updateShift(params.branchId, params.shiftId, body);
  }

  @Delete(':branchId/shifts/:shiftId')
  @RequirePermissions('DELETE.SHIFT')
  @ApiOperation({ summary: 'Delete a shift' })
  removeShift(
    @Param(new ZodParamPipe(shiftParamsSchema)) params: { branchId: string; shiftId: string },
  ) {
    return this.branchesService.removeShift(params.branchId, params.shiftId);
  }
}
