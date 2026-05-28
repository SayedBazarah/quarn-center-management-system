import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  createUserSchema,
  updateUserSchema,
  userQuerySchema,
  CreateUserDto,
  UpdateUserDto,
  UserQuery,
} from './users.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';
import { AuthUser } from '../../shared/types';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('READ.USER')
  @ApiOperation({ summary: 'List system users (staff)' })
  findAll(@Query(new ZodQueryPipe(userQuerySchema)) query: UserQuery) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions('READ.USER')
  @ApiOperation({ summary: 'Get a user by id' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.usersService.findOne(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.USER')
  @ApiOperation({ summary: 'Create a user' })
  create(@Body(new ZodValidationPipe(createUserSchema)) body: CreateUserDto) {
    return this.usersService.create(body);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.USER')
  @ApiOperation({ summary: 'Update a user' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateUserSchema)) body: UpdateUserDto,
  ) {
    return this.usersService.update(params.id, body);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.USER')
  @ApiOperation({ summary: 'Delete a user' })
  remove(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.remove(params.id, actor.id);
  }
}
