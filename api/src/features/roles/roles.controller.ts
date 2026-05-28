import { Controller, Get, Post, Patch, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { createRoleSchema, updateRoleSchema, CreateRoleDto, UpdateRoleDto } from './roles.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('api/roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get('permissions')
  @RequirePermissions('READ.ROLE')
  @ApiOperation({ summary: 'List the permission catalog (grouped)' })
  listPermissions() {
    return this.rolesService.listPermissions();
  }

  @Get()
  @RequirePermissions('READ.ROLE')
  @ApiOperation({ summary: 'List all roles' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  @RequirePermissions('READ.ROLE')
  @ApiOperation({ summary: 'Get a role by id' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.rolesService.findOne(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.ROLE')
  @ApiOperation({ summary: 'Create a role' })
  create(@Body(new ZodValidationPipe(createRoleSchema)) body: CreateRoleDto) {
    return this.rolesService.create(body);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.ROLE')
  @ApiOperation({ summary: 'Update a role' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateRoleSchema)) body: UpdateRoleDto,
  ) {
    return this.rolesService.update(params.id, body);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.ROLE')
  @ApiOperation({ summary: 'Delete a role' })
  remove(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.rolesService.remove(params.id);
  }
}
