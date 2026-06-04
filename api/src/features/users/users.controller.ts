import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  createUserSchema,
  updateUserSchema,
  userQuerySchema,
  userRejectSchema,
  CreateUserDto,
  UpdateUserDto,
  UserQuery,
  UserRejectDto,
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

  @Get('pending')
  @RequirePermissions('ACCEPT.USER')
  @ApiOperation({ summary: 'List users awaiting Owner approval' })
  findPending() {
    return this.usersService.findPending();
  }

  @Get(':id')
  @RequirePermissions('READ.USER')
  @ApiOperation({ summary: 'Get a user by id' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.usersService.findOne(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.USER')
  @ApiOperation({ summary: 'Create a user (Admin-created users await Owner approval)' })
  create(
    @Body(new ZodValidationPipe(createUserSchema)) body: CreateUserDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.create(body, actor);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.USER')
  @ApiOperation({ summary: 'Update a user (Admin edits are staged for Owner approval)' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateUserSchema)) body: UpdateUserDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.update(params.id, body, actor);
  }

  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('ACCEPT.USER')
  @ApiOperation({ summary: 'Approve a pending user / staged change (Owner only)' })
  accept(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.accept(params.id, actor);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('ACCEPT.USER')
  @ApiOperation({ summary: 'Reject a pending user (deactivate) / discard staged change (Owner only)' })
  reject(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(userRejectSchema)) body: UserRejectDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.reject(params.id, actor, body.reason);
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
