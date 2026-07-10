import { CanActivate, ExecutionContext, Injectable,ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLE_KEYS } from '../decorators/roles.decorator';
import { Role } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector:Reflector){}
  canActivate(
    context: ExecutionContext,
  ): boolean  {
    const reqiredRole= this.reflector.getAllAndOverride<Role[]>(ROLE_KEYS,[
      context.getHandler(),
      context.getClass(),
    ]);
    if(!reqiredRole){
      return true;
    }
    const {user}=context.switchToHttp().getRequest();

    if(!user){
      throw new ForbiddenException("No user found on request");
    }

    const hasRole=reqiredRole.includes(user.role);
    if(!hasRole){
      throw new ForbiddenException(`Reqquires one of these roles: ${reqiredRole.join(', ')}`);
    }
    return true;
  }
}
