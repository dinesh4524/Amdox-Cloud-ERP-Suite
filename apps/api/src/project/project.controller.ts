import { Controller, Get, Post, Put, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { ProjectService } from './project.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum, ProjectStatus, TaskStatus, TaskPriority } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantRequest } from '../middleware/tenant.middleware';

class CreateProjectDto {
  name: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  status?: ProjectStatus;
  budget?: number;
}

class CreateTaskDto {
  projectId: string;
  name: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  priority?: TaskPriority;
  assigneeId?: string;
}

@ApiTags('Project Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('project')
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Get('projects')
  @ApiOperation({ summary: 'List all projects' })
  async getProjects(@Request() req: TenantRequest) {
    return this.projectService.getProjects(req.tenantId!);
  }

  @Get('projects/:id')
  @ApiOperation({ summary: 'Get project detailing with timeline and Kanban board' })
  async getProjectById(@Request() req: TenantRequest, @Param('id') id: string) {
    return this.projectService.getProjectById(req.tenantId!, id);
  }

  @Post('projects')
  @Roles(RoleEnum.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Create a new project pipeline' })
  async createProject(@Request() req: TenantRequest, @Body() dto: CreateProjectDto) {
    return this.projectService.createProject(req.tenantId!, dto);
  }

  @Post('tasks')
  @Roles(RoleEnum.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Create a task under a project' })
  async createTask(@Request() req: TenantRequest, @Body() dto: CreateTaskDto) {
    return this.projectService.createTask(req.tenantId!, dto);
  }

  @Put('tasks/:id/status')
  @ApiOperation({ summary: 'Update Kanban board task status' })
  async updateStatus(@Request() req: TenantRequest, @Param('id') id: string, @Body('status') status: TaskStatus) {
    return this.projectService.updateTaskStatus(req.tenantId!, id, status);
  }

  @Post('tasks/:id/dependency')
  @Roles(RoleEnum.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Declare task dependency (DAG checked)' })
  async addDependency(
    @Request() req: TenantRequest,
    @Param('id') id: string,
    @Body('dependsOnTaskId') dependsOnTaskId: string,
  ) {
    return this.projectService.addTaskDependency(req.tenantId!, id, dependsOnTaskId);
  }

  @Get('my-tasks')
  @ApiOperation({ summary: 'List tasks assigned to current user' })
  async getMyTasks(@Request() req: TenantRequest) {
    return this.projectService.getTasksByAssignee(req.tenantId!, req.user!.userId);
  }
}
