import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { LevelsService } from './levels.service';
import {
  createLevelSchema,
  updateLevelSchema,
  levelQuerySchema,
  registerMemberSchema,
  updateMemberSchema,
  membershipQuerySchema,
  memberParamSchema,
  CreateLevelDto,
  UpdateLevelDto,
  LevelQuery,
  RegisterMemberDto,
  UpdateMemberDto,
  MembershipQuery,
  MemberParam,
} from './levels.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';
import { AuthUser } from '../../shared/types';

@ApiTags('Levels')
@ApiBearerAuth()
@Controller('api/levels')
export class LevelsController {
  constructor(private readonly levelsService: LevelsService) {}

  @Get()
  @RequirePermissions('READ.LEVEL')
  @ApiOperation({ summary: 'List levels (filter by search/isActive/teacherId)' })
  findAll(@Query(new ZodQueryPipe(levelQuerySchema)) query: LevelQuery) {
    return this.levelsService.findAll(query);
  }

  // Declared before `:id` so "memberships" isn't captured as a level id.
  @Get('memberships')
  @RequirePermissions('READ.LEVEL')
  @ApiOperation({ summary: 'Flat membership lookup (by studentId/teacherId)' })
  findMemberships(@Query(new ZodQueryPipe(membershipQuerySchema)) query: MembershipQuery) {
    return this.levelsService.findMemberships(query);
  }

  @Get(':id')
  @RequirePermissions('READ.LEVEL')
  @ApiOperation({ summary: 'Get a level by id' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.levelsService.findOne(params.id);
  }

  @Get(':id/members')
  @RequirePermissions('READ.LEVEL')
  @ApiOperation({ summary: 'List the students registered in a level' })
  listMembers(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.levelsService.listMembers(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.LEVEL')
  @ApiOperation({ summary: 'Create a level' })
  create(
    @Body(new ZodValidationPipe(createLevelSchema)) body: CreateLevelDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.levelsService.create(body, actor);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.LEVEL')
  @ApiOperation({ summary: 'Update a level' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateLevelSchema)) body: UpdateLevelDto,
  ) {
    return this.levelsService.update(params.id, body);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.LEVEL')
  @ApiOperation({ summary: 'Delete a level (and its memberships)' })
  remove(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.levelsService.remove(params.id);
  }

  // --- Members ---------------------------------------------------------------
  // Managing a level's roster (register / change teacher / remove) is gated by
  // UPDATE.LEVEL.
  @Post(':id/members')
  @RequirePermissions('UPDATE.LEVEL')
  @ApiOperation({ summary: 'Register a student in a level (with a teacher)' })
  registerMember(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(registerMemberSchema)) body: RegisterMemberDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.levelsService.registerMember(params.id, body, actor);
  }

  @Patch(':id/members/:memberId')
  @RequirePermissions('UPDATE.LEVEL')
  @ApiOperation({ summary: "Change a member's teacher" })
  updateMember(
    @Param(new ZodParamPipe(memberParamSchema)) params: MemberParam,
    @Body(new ZodValidationPipe(updateMemberSchema)) body: UpdateMemberDto,
  ) {
    return this.levelsService.updateMember(params.id, params.memberId, body);
  }

  @Delete(':id/members/:memberId')
  @RequirePermissions('UPDATE.LEVEL')
  @ApiOperation({ summary: 'Remove a student from a level' })
  removeMember(@Param(new ZodParamPipe(memberParamSchema)) params: MemberParam) {
    return this.levelsService.removeMember(params.id, params.memberId);
  }
}
