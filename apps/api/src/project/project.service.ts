import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectStatus, TaskStatus, TaskPriority } from '@prisma/client';

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  // --- PROJECTS ---
  async getProjects(tenantId: string) {
    return this.prisma.project.findMany({
      where: { tenantId },
      include: { _count: { select: { tasks: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProjectById(tenantId: string, id: string) {
    const proj = await this.prisma.project.findFirst({
      where: { id, tenantId },
      include: {
        tasks: {
          include: {
            assignee: true,
            dependencies: { include: { dependsOnTask: true } },
          },
        },
      },
    });
    if (!proj) throw new NotFoundException('Project not found');
    return proj;
  }

  async createProject(
    tenantId: string,
    dto: {
      name: string;
      description?: string;
      startDate?: Date;
      endDate?: Date;
      status?: ProjectStatus;
      budget?: number;
    },
  ) {
    return this.prisma.project.create({
      data: {
        ...dto,
        tenantId,
      },
    });
  }

  // --- TASKS & DAG DEPENDENCIES ---
  async createTask(
    tenantId: string,
    dto: {
      projectId: string;
      name: string;
      description?: string;
      startDate?: Date;
      endDate?: Date;
      priority?: TaskPriority;
      assigneeId?: string;
    },
  ) {
    // Verify project exists
    const proj = await this.prisma.project.findFirst({ where: { id: dto.projectId, tenantId } });
    if (!proj) throw new NotFoundException('Project not found');

    return this.prisma.task.create({
      data: {
        ...dto,
        status: TaskStatus.TODO,
        tenantId,
      },
    });
  }

  async updateTaskStatus(tenantId: string, taskId: string, status: TaskStatus) {
    const task = await this.prisma.task.findFirst({ where: { id: taskId, tenantId } });
    if (!task) throw new NotFoundException('Task not found');

    return this.prisma.task.update({
      where: { id: taskId },
      data: { status },
    });
  }

  async addTaskDependency(tenantId: string, taskId: string, dependsOnTaskId: string) {
    if (taskId === dependsOnTaskId) {
      throw new BadRequestException('A task cannot depend on itself');
    }

    // Verify tasks exist
    const task = await this.prisma.task.findFirst({ where: { id: taskId, tenantId } });
    const depTask = await this.prisma.task.findFirst({ where: { id: dependsOnTaskId, tenantId } });

    if (!task || !depTask) {
      throw new NotFoundException('One or both tasks not found');
    }

    // Check if the dependency already exists
    const existing = await this.prisma.taskDependency.findUnique({
      where: {
        taskId_dependsOnTaskId: { taskId, dependsOnTaskId },
      },
    });
    if (existing) return existing;

    // Check DAG cycle (circular dependency check)
    // Does dependsOnTaskId transitively depend on taskId?
    const hasCycle = await this.checkTransitiveDependency(tenantId, dependsOnTaskId, taskId);
    if (hasCycle) {
      throw new BadRequestException('Circular dependency detected! Adding this relation would create a cycle.');
    }

    return this.prisma.taskDependency.create({
      data: {
        taskId,
        dependsOnTaskId,
      },
    });
  }

  private async checkTransitiveDependency(tenantId: string, startTaskId: string, targetTaskId: string): Promise<boolean> {
    // BFS or DFS traversal to find targetTaskId starting from startTaskId
    const visited = new Set<string>();
    const queue: string[] = [startTaskId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === targetTaskId) {
        return true;
      }
      visited.add(current);

      // Find children dependencies (things current depends on)
      const deps = await this.prisma.taskDependency.findMany({
        where: { taskId: current },
      });

      for (const d of deps) {
        if (!visited.has(d.dependsOnTaskId) && !queue.includes(d.dependsOnTaskId)) {
          queue.push(d.dependsOnTaskId);
        }
      }
    }

    return false;
  }

  async getTasksByAssignee(tenantId: string, assigneeId: string) {
    return this.prisma.task.findMany({
      where: { tenantId, assigneeId },
      include: { project: true },
    });
  }
}
